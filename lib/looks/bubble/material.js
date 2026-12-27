import { statusTint } from 'astryx-skeuomorphic/scene';
import { createFloat } from './float.js';
import { interferenceTable } from './interference.js';
import { createLetters } from './letters.js';
import { createSmoke, hueOf, smokeIn } from './smoke.js';
import { BUBBLE, LAY, LIQUID, MIDDLE, SHEET, WATER, WELL } from './shaders.js';
/** Drifting needs no more than this; anything you touch gets every frame. */
const DRIFT_SECONDS = 1 / 30;
/** How much colour a small label holds. Its words are dark, so it stays pale. */
const CHIP_DYE = 0.5;
const CLEAR = [1, 1, 1, 0];
/** Pool pixels to a CSS pixel. It is soft all over, so few are plenty. */
const WATER_SCALE = 0.4;
/** How far in from a card's edge the film still curves, corners included. */
const RIM = 28;
/** How far out its shade reaches. */
const SHADE = 32;
const fraction = (x) => x - Math.floor(x);
const random = (n) => fraction(Math.sin(n * 127.1) * 43758.5453);
/** A bubble that belongs to no component. */
const loose = (id, x, y, radius, opacity) => ({
    id, el: document.body, kind: 'knob', target: 'loose', parent: null, place: [0, 0],
    x: x - radius, y: y - radius, width: radius * 2, height: radius * 2,
    radii: [radius, radius, radius, radius],
    color: CLEAR, press: 0, hover: 0, focus: 0, on: 0, opacity, isDisabled: false, busy: 0, rounds: 0,
});
/** A few, rising slowly behind the page. Each goes round again for ever. */
function risers({ sceneWidth, sceneHeight, time }, words) {
    const count = Math.min(22, Math.round((sceneWidth * sceneHeight) / 90_000));
    return Array.from({ length: count }, (_, i) => {
        const radius = 5 + 19 * random(i + 1) ** 2.2;
        const span = sceneHeight + 120;
        const travelled = random(i + 31) * span + time * (5 + radius * 0.35);
        const lap = Math.floor(travelled / span);
        const risen = travelled % span;
        // Each lap takes, of a few lanes, the one with the fewest words in its way.
        let x = 0;
        let fewest = Infinity;
        for (let lane = 0; lane < 7; lane++) {
            const at = random(i * 7.3 + lane * 1.9 + lap * 3.7 + 61) * sceneWidth;
            const met = words.filter(word => at > word.left - radius - 24 && at < word.right + radius + 24).length;
            if (met < fewest)
                [x, fewest] = [at, met];
        }
        x += Math.sin(time * (0.25 + random(i + 7) * 0.2) + i) * 9;
        const y = sceneHeight + 60 - risen;
        // Words it cannot miss, it fades out for well before it reaches them.
        let clear = 1;
        for (const { left, right, top, bottom } of words) {
            const gap = Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom)) - radius;
            clear = Math.min(clear, Math.max(0, (gap - 5) / 16));
        }
        return loose(1000 + i, x, y, radius, 0.75 * clear * Math.min(1, risen / 160, (span - risen) / 160));
    }).filter(({ opacity }) => opacity > 0.01);
}
/** A drawer has no rim along the screen's edge, so draw it running on past. */
function runOn(shape) {
    const [topLeft, topRight, bottomRight, bottomLeft] = shape.radii;
    if (shape.target !== 'drawer' || !(topLeft || topRight || bottomRight || bottomLeft))
        return shape;
    const past = (a, b) => (a + b === 0 ? RIM : 0);
    const [left, right, top, bottom] = [past(topLeft, bottomLeft), past(topRight, bottomRight), past(topLeft, topRight), past(bottomLeft, bottomRight)];
    return { ...shape, x: shape.x - left, y: shape.y - top, width: shape.width + left + right, height: shape.height + top + bottom };
}
/** A press shakes a few beads loose. */
function beads({ taps }) {
    return taps.flatMap(({ x, y, age }) => {
        if (age > 1.9)
            return [];
        return [0, 1, 2, 3].map(i => {
            const seed = fraction(x * 0.137 + y * 0.071) * 90 + i;
            const side = (random(seed) - 0.5) * 46;
            const spread = 1 - Math.exp(-age * 2.5);
            const lift = 10 + age * (16 + 22 * random(seed + 9));
            return loose(2000 + i, x + side * spread + Math.sin(age * 4 + i * 2) * 1.5, y - lift, 2.5 + 3 * random(seed + 4), 0.9 * Math.min(1, age * 5) * Math.min(1, (1.9 - age) * 2));
        });
    });
}
/** What a part is filled with: clear, or liquid of its own colour. */
function dyeOf(shape, accent, frame) {
    const { el, target, color } = shape;
    const rgb = (c, amount) => [c[0], c[1], c[2], amount];
    if (target === 'button') {
        const variant = el.dataset.variant;
        if (variant === 'primary' || variant === 'destructive')
            return rgb(color, shape.isDisabled ? 0.45 : 0.97);
    }
    if (target === 'chat-message-bubble')
        return rgb(color, el.dataset.sender === 'user' ? 0.97 : 0.42);
    if (target === 'chip') {
        const hue = hueOf(el);
        return hue ? rgb(frame.token(`--skeu-smoke-${hue}`), CHIP_DYE) : rgb(color, 0.35);
    }
    if (target === 'toggle-button')
        return rgb(accent, 0.94 * shape.on);
    if (isMark(shape))
        return rgb(accent, 0.97);
    if (isProgress(shape))
        return rgb(color, 0.86);
    return rgb(color, target === 'kbd-key' ? 0.35 : target === 'segmented-control-item' ? 0.42 : shape.kind === 'knob' ? 0.08 : 0.2);
}
/** The liquid lies in its groove with a little glass showing all round. */
function inGroove(shape, groove) {
    if (!groove)
        return shape;
    const gap = 1.5;
    const left = Math.max(shape.x, groove.x + gap);
    const right = Math.min(shape.x + shape.width, groove.x + groove.width - gap);
    const height = groove.height - 2 * gap;
    const r = height / 2;
    return { ...shape, x: left, y: groove.y + gap, width: Math.max(0, right - left), height, radii: [r, r, r, r] };
}
/** A button in full colour or something you said: smoke all through. */
const isFilled = ({ el, target, isDisabled }) => target === 'button' ? !isDisabled && /^(primary|destructive)$/.test(el.dataset.variant ?? '')
    : target === 'chat-message-bubble' && el.dataset.sender === 'user';
/** A toast with bad news. White words lie on it, so it keeps its colour to the edge. */
const isDyed = ({ el, target }) => target === 'toast' && el.dataset.type === 'error';
const isMark = ({ target }) => target === 'checkbox-indicator' || target === 'radio-indicator';
const isProgress = ({ target }) => target === 'progress-bar-fill';
/** Progress is one bubble, blown longer as it goes, and a little fuller than the groove it lies in. */
function blown(shape) {
    const groove = shape.parent;
    if (!groove)
        return shape;
    const height = groove.height + 1;
    const width = shape.width < 0.5 ? 0 : Math.max(height, shape.width);
    const r = Math.min(height, width) / 2;
    return { ...shape, y: groove.y - 0.5, width, height, radii: [r, r, r, r], opacity: width ? shape.opacity : 0 };
}
/** Seconds from one bubble to the next, and when in that time it is full and when it pops. */
const SPIN = { round: 3, full: 1.9, pop: 2.45, gone: 2.8 };
/** Waiting: a bubble like any button's is blown until it pops, and leaves a few drops. */
function spun(shape, { time, reducesMotion }) {
    const at = reducesMotion ? SPIN.full : time % SPIN.round;
    const [x, y, most] = [shape.x + shape.width / 2, shape.y + shape.height / 2, Math.min(shape.width, shape.height) / 2];
    if (at < SPIN.pop) {
        const blown = Math.min(1, at / SPIN.full);
        // It swells fast, then slowly, and strains a little before it goes.
        const r = most * ((1 - (1 - blown) ** 2.4) * 0.94 + 0.06 * Math.max(0, (at - SPIN.full) / (SPIN.pop - SPIN.full)));
        if (r < 0.8)
            return { main: null, drops: [] };
        return { main: { ...shape, x: x - r, y: y - r, width: 2 * r, height: 2 * r, radii: [r, r, r, r] }, drops: [] };
    }
    const gone = (at - SPIN.pop) / (SPIN.gone - SPIN.pop);
    if (gone >= 1)
        return { main: null, drops: [] };
    const drops = Array.from({ length: 6 }, (_, i) => {
        const turn = i * 1.047 + random(i + 3) * 0.7;
        const out = most * (0.9 + 0.35 * (1 - (1 - gone) ** 2));
        return loose(3000 + i, x + Math.cos(turn) * out, y + Math.sin(turn) * out + gone * gone * 2, most * (0.09 + 0.07 * random(i + 11)), shape.opacity * (1 - gone));
    });
    return { main: null, drops };
}
/** Ticking a box blows a bubble of liquid up in its dimple. */
function fillOf(shape) {
    const gap = 1 + (1 - shape.on) * (shape.width / 2 - 1);
    const size = shape.width - 2 * gap;
    const r = size / 2;
    return { ...shape, x: shape.x + gap, y: shape.y + gap, width: size, height: size, radii: [r, r, r, r], opacity: shape.opacity * Math.min(1, shape.on * 3) };
}
/** How much of a step's bar is full, from 0 to 1, while Core animates it. */
function stepFill({ el }) {
    const { transform } = getComputedStyle(el, '::before');
    return transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).a;
}
/**
 * Soap bubbles on a still pool. Bubbles are clear, take their colour from the
 * thickness of their skin, and are lit by one window up and to the left.
 */
export const soapFilm = kit => {
    const { gl, program, target, bindScreen, drawView, drawShape } = kit;
    const water = program(WATER);
    const lay = program(LAY);
    const middle = program(MIDDLE);
    const sheet = program(SHEET);
    const well = program(WELL);
    const liquid = program(LIQUID);
    const bubble = program(BUBBLE);
    const pool = target(2);
    /** The pool with every card's level middle laid on it, at the same size. */
    const calm = target();
    const float = createFloat();
    const smoke = createSmoke(kit);
    const letters = createLetters(kit);
    const texture = (filter) => {
        const made = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, made);
        for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
            gl.texParameteri(gl.TEXTURE_2D, name, filter);
        for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
            gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
        return made;
    };
    const film = texture(gl.LINEAR);
    const table = interferenceTable();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, table.length / 4, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, table);
    /** The page so far, for bubbles to look through. */
    const back = texture(gl.LINEAR);
    let backSize = '';
    let isCold = true;
    let isPoolStale = false;
    let poolFor = '';
    let waited = 0;
    let sinceSmoke = 0;
    // A machine that cannot keep up gets a still pool: it moves when touched and
    // sleeps in between, rather than stuttering along for ever.
    let pace = 16;
    let isTired = false;
    let lastCall = 0;
    let drawn = '';
    return {
        draw(frame) {
            const { view } = frame;
            // What opens above the page is drawn on a canvas that is in no document.
            // It holds still until it is used, and no bubbles pass behind its words.
            const isLayer = !frame.isPage;
            const shapes = isLayer ? frame.shapes.map(runOn) : frame.shapes;
            waited += frame.dt;
            const clock = performance.now();
            const gap = clock - lastCall;
            lastCall = clock;
            if (gap < 1000)
                pace += (Math.min(gap, 200) - pace) * 0.06;
            if (pace > 66)
                isTired = true;
            else if (pace < 40)
                isTired = false;
            // Between drifting frames, leave the last picture up. Anything the
            // reader does shows in one of these numbers.
            const isBusy = frame.taps.some(tap => tap.age < 2.5) ||
                shapes.some(({ busy, press, hover, focus }) => busy > 0 || [press, hover, focus].some(v => v > 0 && v < 1));
            let sum = 0;
            for (const { x, y, width, height, on, id } of shapes)
                sum += (x + 3 * y + 7 * width + 11 * height + 97 * on) * (1 + (id % 13));
            const now = () => [view.y, view.width, view.height, frame.dpr, frame.isDark, frame.ground, shapes.length, sum.toFixed(0)].join();
            if (frame.canKeep && !frame.reducesMotion && !isBusy && waited < DRIFT_SECONDS - 0.004 && now() === drawn)
                return 'kept';
            const dt = Math.min(waited, 0.05);
            waited = 0;
            sinceSmoke += dt;
            // A tired pool must not bob: moving a part would wake it straight up again.
            if (!isTired || isBusy)
                float.update(frame, dt);
            sum = 0;
            for (const { x, y, width, height, on, id } of shapes)
                sum += (x + 3 * y + 7 * width + 11 * height + 97 * on) * (1 + (id % 13));
            drawn = now();
            const viewBox = [view.x, view.y, view.width, view.height];
            const taps = new Array(16).fill(0);
            if (!frame.reducesMotion)
                frame.taps.slice(-4).forEach(({ x, y, age }, i) => taps.splice(i * 4, 4, x, y, age, 1));
            const accent = frame.token('--color-accent');
            const card = frame.token('--color-background-card');
            /** Coloured cards, dyed bubbles, and what hangs in each. */
            const smoky = new Map();
            const filled = new Map();
            for (const shape of shapes) {
                if (shape.y > view.y + view.height + SHADE || shape.y + shape.height < view.y - SHADE)
                    continue;
                const hue = smokeIn(shape, frame);
                if (hue)
                    smoky.set(shape, hue);
                // A card's smoke has settled; a message is too low for that, and is full.
                if (hue || isFilled(shape))
                    filled.set(shape, hue && shape.target !== 'field-status' ? 0 : 1);
            }
            /** A smoky card is clear itself. */
            const clear = (shape) => (smoky.has(shape) ? { ...shape, color: card } : shape);
            const empty = frame.token('--skeu-well');
            const over = () => {
                gl.enable(gl.BLEND);
                gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            };
            /** Paints only inside a box of scene pixels. Boxes that touch never overlap. */
            const within = (left, top, right, bottom, paint) => {
                const px = (value) => Math.round(value * frame.dpr);
                const [x, x2, y, y2] = [px(left - view.x), px(right - view.x), px(top - view.y), px(bottom - view.y)];
                if (x2 <= x || y2 <= y)
                    return;
                gl.enable(gl.SCISSOR_TEST);
                gl.scissor(x, gl.drawingBufferHeight - y2, x2 - x, y2 - y);
                paint();
                gl.disable(gl.SCISSOR_TEST);
            };
            const copyBack = () => {
                const size = `${gl.drawingBufferWidth}x${gl.drawingBufferHeight}`;
                gl.activeTexture(gl.TEXTURE1);
                gl.bindTexture(gl.TEXTURE_2D, back);
                if (size !== backSize)
                    gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, 0);
                else
                    gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
                backSize = size;
            };
            bubble.texture('u_film', film, 0);
            sheet.texture('u_film', film, 0);
            liquid.texture('u_film', film, 0);
            const drawBubble = (shape, dye, isLone, wobble = 0, words = null) => {
                if (words)
                    bubble.set({ u_lift: words.lift, u_wordsBox: [words.groove.x, words.groove.y, words.groove.width, words.groove.height], u_isPoked: !!words.poke });
                if (words?.poke)
                    bubble.set({ u_poke: [words.poke.x, words.poke.y, words.poke.dent, words.poke.ripple], u_ring: words.poke.ring });
                bubble.set({ u_smoke: [0, 0, 0, filled.has(shape) ? 1 : 0], u_dye: dye, u_lone: isLone, u_hasWords: words !== null, u_lens: shape.kind === 'knob' && !isLone, u_wobble: wobble, u_prose: shape.target === 'chat-message-bubble', u_ground: frame.ground.slice(0, 3) });
                drawShape(bubble, frame, shape, Math.min(shape.width, shape.height) * 0.6 + 4);
            };
            // The pool, small, then the loose bubbles on it, behind everything. At
            // rest it changes so slowly that every other frame can use the last one.
            if (isCold) {
                // Drivers finish building a shader the first time it draws. Do that now,
                // under the first picture, and not at the first tap.
                isCold = false;
                bindScreen();
                over();
                const spot = loose(0, view.x + 8, view.y + 8, 4, 0);
                for (const part of [well, liquid, sheet, bubble])
                    drawShape(part, frame, spot, 1);
            }
            gl.disable(gl.BLEND);
            const place = [view.y, view.width, view.height, frame.isDark, frame.ground, shapes.length].join();
            isPoolStale = isBusy || !isPoolStale || place !== poolFor;
            poolFor = place;
            if (isPoolStale) {
                pool.resize(view.width * WATER_SCALE, view.height * WATER_SCALE);
                pool.bind();
                water.set({ u_ground: frame.ground.slice(0, 3), u_taps: taps });
                drawView(water, frame);
                if (filled.size)
                    smoke.draw(frame, sinceSmoke, filled);
                sinceSmoke = 0;
                calm.resize(view.width * WATER_SCALE, view.height * WATER_SCALE);
                calm.bind();
                lay.texture('u_water', pool.textures[0], 2);
                drawView(lay, frame);
                middle.texture('u_film', film, 0);
                middle.texture('u_water', pool.textures[0], 2);
                middle.texture('u_motion', pool.textures[1], 3);
                middle.texture('u_fume', smoke.texture, 4);
                // Short of the edge, so the soft end of it lies under the sharp rim.
                for (const shape of shapes) {
                    if (shape.kind !== 'sheet')
                        continue;
                    middle.set({ u_dyed: isDyed(shape), u_smoke: smoky.get(shape) ?? CLEAR });
                    drawShape(middle, frame, clear(shape), -RIM / 2);
                }
            }
            bindScreen();
            lay.texture('u_water', calm.textures[0], 2);
            drawView(lay, frame);
            const lone = isLayer ? [] : risers(frame, frame.words());
            if (lone.length) {
                over();
                bubble.texture('u_back', pool.textures[0], 1);
                lone.forEach(shape => drawBubble(shape, CLEAR, true));
                // They pass under the cards, so lay those middles over them again.
                gl.disable(gl.BLEND);
                for (const sheet of shapes) {
                    if (sheet.kind !== 'sheet')
                        continue;
                    for (const { x, y, width } of lone) {
                        const reach = width * 0.6 + 4;
                        within(Math.max(sheet.x + RIM / 2, x - reach), Math.max(sheet.y + RIM / 2, y - reach), Math.min(sheet.x + sheet.width - RIM / 2, x + width + reach), Math.min(sheet.y + sheet.height - RIM / 2, y + width + reach), () => drawView(lay, frame));
                    }
                }
            }
            over();
            sheet.texture('u_water', pool.textures[0], 2);
            sheet.texture('u_motion', pool.textures[1], 3);
            sheet.texture('u_fume', smoke.texture, 4);
            sheet.set({ u_accent: accent.slice(0, 3) });
            let track = null;
            for (const shape of shapes) {
                if (shape.target === 'slider-track')
                    track = shape;
                if (shape.kind === 'sheet') {
                    // Four strips round the rim; the middle is already on the page.
                    const [left, top, right, bottom] = [shape.x, shape.y, shape.x + shape.width, shape.y + shape.height];
                    const across = Math.min(RIM, shape.width / 2);
                    const down = Math.min(RIM, shape.height / 2);
                    sheet.set({ u_dyed: isDyed(shape), u_smoke: smoky.get(shape) ?? CLEAR });
                    const drawing = clear(shape);
                    const paint = () => drawShape(sheet, frame, drawing, SHADE);
                    within(left - SHADE, top - SHADE, right + SHADE, top + down, paint);
                    within(left - SHADE, bottom - down, right + SHADE, bottom + SHADE, paint);
                    within(left - SHADE, top + down, left + across, bottom - down, paint);
                    within(right - across, top + down, right + SHADE, bottom - down, paint);
                }
                else if (shape.kind === 'well') {
                    // What is ticked or switched on is the same dimple with liquid in it.
                    const holds = isMark(shape) || shape.target === 'switch';
                    well.set({ u_wall: shape.height > 40 ? 11 : 8 });
                    drawShape(well, frame, { ...shape, color: holds ? empty : statusTint(frame, shape, 0.07) }, 8);
                    if (shape.target === 'switch' && shape.on > 0.02) {
                        drawShape(liquid, frame, inGroove({ ...shape, color: accent, opacity: shape.opacity * shape.on }, shape), 1);
                    }
                    if (shape.target === 'step-bar') {
                        const full = stepFill(shape);
                        if (full > 0.01)
                            drawShape(liquid, frame, inGroove({ ...shape, color: accent, width: shape.width * full }, shape), 1);
                    }
                }
                else if (shape.kind === 'fill' && !isProgress(shape))
                    drawShape(liquid, frame, inGroove(shape, shape.target === 'slider-fill' ? track : shape.parent), 1);
            }
            const loosened = frame.reducesMotion || isLayer ? [] : beads(frame);
            const marks = shapes.filter(shape => isMark(shape) && shape.on > 0.02).map(fillOf);
            const raised = [...marks, ...shapes.filter(isProgress).map(blown), ...shapes.filter(({ kind, target }) => (kind === 'key' && target !== 'spinner') || kind === 'knob')];
            const spinners = shapes.filter(({ el, target, y, height }) => 
            // Some fields keep one ready, out of sight.
            target === 'spinner' && y < view.y + view.height && y + height > view.y && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }));
            const moving = new Set();
            if (raised.length || loosened.length || spinners.length) {
                copyBack();
                bubble.texture('u_back', back, 1);
                bubble.texture('u_fume', smoke.texture, 4);
                bubble.texture('u_words', letters.texture, 5);
                for (const shape of raised) {
                    const wobble = frame.reducesMotion ? 0 : float.wobble(shape, frame.taps, dt);
                    const words = letters.draw(frame, shape) ?? letters.press(frame, shape, float.since(shape));
                    if (words)
                        moving.add(words.groove.el);
                    drawBubble(shape, dyeOf(shape, accent, frame), false, wobble, words);
                }
                for (const shape of spinners) {
                    const { main, drops } = spun(shape, frame);
                    if (main)
                        drawBubble(main, dyeOf(shape, accent, frame), false, frame.reducesMotion ? 0 : 0.35 * Math.sin(frame.time * 5));
                    drops.forEach(drop => drawBubble(drop, CLEAR, false));
                }
                loosened.forEach(shape => drawBubble(shape, CLEAR, false));
            }
            letters.show(moving);
            return !frame.reducesMotion && (isBusy || spinners.length > 0 || (!isTired && !isLayer));
        },
        dispose() {
            float.dispose();
            letters.dispose();
        },
    };
};

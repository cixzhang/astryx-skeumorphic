import { createFloat } from './float.js';
import { interferenceTable } from './interference.js';
import { BUBBLE, LAY, LIQUID, SHEET, WATER, WELL } from './shaders.js';
/** Drifting needs no more than this; anything you touch gets every frame. */
const DRIFT_SECONDS = 1 / 30;
const CLEAR = [1, 1, 1, 0];
/** Pool pixels to a CSS pixel. It is soft all over, so few are plenty. */
const WATER_SCALE = 0.5;
const fraction = (x) => x - Math.floor(x);
const random = (n) => fraction(Math.sin(n * 127.1) * 43758.5453);
/** A bubble that belongs to no component. */
const loose = (id, x, y, radius, opacity) => ({
    id, el: document.body, kind: 'knob', target: 'loose', parent: null,
    x: x - radius, y: y - radius, width: radius * 2, height: radius * 2,
    radii: [radius, radius, radius, radius],
    color: CLEAR, press: 0, hover: 0, focus: 0, on: 0, opacity, isDisabled: false,
});
/** A few, rising slowly behind the page. Each goes round again for ever. */
function risers({ sceneWidth, sceneHeight, time }) {
    const count = Math.min(22, Math.round((sceneWidth * sceneHeight) / 90_000));
    return Array.from({ length: count }, (_, i) => {
        const radius = 5 + 19 * random(i + 1) ** 2.2;
        const span = sceneHeight + 120;
        const risen = (random(i + 31) * span + time * (5 + radius * 0.35)) % span;
        const sway = Math.sin(time * (0.25 + random(i + 7) * 0.2) + i) * 9;
        const y = sceneHeight + 60 - risen;
        return loose(1000 + i, random(i + 61) * sceneWidth + sway, y, radius, 0.75 * Math.min(1, risen / 160, (span - risen) / 160));
    });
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
function dyeOf(shape, accent) {
    const { el, target, color } = shape;
    const rgb = (c, amount) => [c[0], c[1], c[2], amount];
    if (target === 'button') {
        const variant = el.dataset.variant;
        if (variant === 'primary' || variant === 'destructive')
            return rgb(color, shape.isDisabled ? 0.45 : 0.97);
    }
    if (target === 'toggle-button')
        return rgb(accent, 0.94 * shape.on);
    if (isMark(shape))
        return rgb(accent, 0.97);
    return rgb(color, target === 'kbd-key' ? 0.35 : target === 'segmented-control-item' ? 0.42 : shape.kind === 'knob' ? 0.08 : 0.2);
}
/** The liquid lies in its groove with a little glass showing all round. */
function inGroove(shape, track) {
    const groove = shape.target === 'slider-fill' ? track : shape.parent;
    if (!groove)
        return shape;
    const gap = 1.5;
    const left = Math.max(shape.x, groove.x + gap);
    const right = Math.min(shape.x + shape.width, groove.x + groove.width - gap);
    const height = groove.height - 2 * gap;
    const r = height / 2;
    return { ...shape, x: left, y: groove.y + gap, width: Math.max(0, right - left), height, radii: [r, r, r, r] };
}
const isMark = ({ target }) => target === 'checkbox-indicator' || target === 'radio-indicator';
/** Ticking a box blows a bubble of liquid up in its dimple. */
function fillOf(shape) {
    const gap = 1 + (1 - shape.on) * (shape.width / 2 - 1);
    const size = shape.width - 2 * gap;
    const r = size / 2;
    return { ...shape, x: shape.x + gap, y: shape.y + gap, width: size, height: size, radii: [r, r, r, r], opacity: shape.opacity * Math.min(1, shape.on * 3) };
}
/**
 * Soap bubbles on a still pool. Bubbles are clear, take their colour from the
 * thickness of their skin, and are lit by one window up and to the left.
 */
export const soapFilm = kit => {
    const { gl, program, target, bindScreen, drawView, drawShape } = kit;
    const water = program(WATER);
    const lay = program(LAY);
    const sheet = program(SHEET);
    const well = program(WELL);
    const liquid = program(LIQUID);
    const bubble = program(BUBBLE);
    const pool = target(2);
    const float = createFloat();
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
    let waited = 0;
    // A machine that cannot keep up gets a still pool: it moves when touched and
    // sleeps in between, rather than stuttering along for ever.
    let pace = 16;
    let isTired = false;
    let lastCall = 0;
    let drawn = '';
    return {
        draw(frame) {
            const { shapes, view } = frame;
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
                shapes.some(({ press, hover, focus }) => [press, hover, focus].some(v => v > 0 && v < 1));
            let sum = 0;
            for (const { x, y, width, height, on, id } of shapes)
                sum += (x + 3 * y + 7 * width + 11 * height + 97 * on) * (1 + (id % 13));
            const now = () => [view.y, view.width, view.height, frame.dpr, frame.isDark, frame.ground, shapes.length, sum.toFixed(0)].join();
            if (!frame.reducesMotion && !isBusy && waited < DRIFT_SECONDS - 0.004 && now() === drawn)
                return true;
            const dt = Math.min(waited, 0.05);
            waited = 0;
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
            const empty = frame.token('--skeu-well');
            const over = () => {
                gl.enable(gl.BLEND);
                gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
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
            const drawBubble = (shape, dye, isLone, wobble = 0) => {
                bubble.set({ u_dye: dye, u_lone: isLone, u_wobble: wobble });
                drawShape(bubble, frame, shape, Math.min(shape.width, shape.height) * 0.6 + 4);
            };
            // The pool, small, then the loose bubbles on it, behind everything.
            gl.disable(gl.BLEND);
            pool.resize(view.width * WATER_SCALE, view.height * WATER_SCALE);
            pool.bind();
            water.set({ u_ground: frame.ground.slice(0, 3), u_taps: taps });
            drawView(water, frame);
            bindScreen();
            lay.texture('u_water', pool.textures[0], 2);
            drawView(lay, frame);
            const lone = risers(frame);
            if (lone.length) {
                over();
                bubble.texture('u_back', pool.textures[0], 1);
                lone.forEach(shape => drawBubble(shape, CLEAR, true));
            }
            over();
            sheet.texture('u_water', pool.textures[0], 2);
            sheet.texture('u_motion', pool.textures[1], 3);
            sheet.set({ u_accent: accent.slice(0, 3) });
            let track = null;
            for (const shape of shapes) {
                if (shape.target === 'slider-track')
                    track = shape;
                if (shape.kind === 'sheet')
                    drawShape(sheet, frame, shape, 40);
                else if (shape.kind === 'well') {
                    const isLiquid = shape.on > 0 && shape.target === 'switch';
                    well.set({ u_wall: shape.height > 40 ? 11 : 8, u_liquid: isLiquid ? shape.on : 0 });
                    drawShape(well, frame, isMark(shape) ? { ...shape, color: empty } : shape, 8);
                }
                else if (shape.kind === 'fill')
                    drawShape(liquid, frame, inGroove(shape, track), 1);
            }
            const loosened = frame.reducesMotion ? [] : beads(frame);
            const marks = shapes.filter(shape => isMark(shape) && shape.on > 0.02).map(fillOf);
            const raised = [...marks, ...shapes.filter(({ kind }) => kind === 'key' || kind === 'knob')];
            if (raised.length || loosened.length) {
                copyBack();
                bubble.texture('u_back', back, 1);
                for (const shape of raised)
                    drawBubble(shape, dyeOf(shape, accent), false, frame.reducesMotion ? 0 : float.wobble(shape, dt));
                loosened.forEach(shape => drawBubble(shape, CLEAR, false));
            }
            return !frame.reducesMotion && (!isTired || isBusy);
        },
        dispose: float.dispose,
    };
};

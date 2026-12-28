import { createTrail, joinBands, statusOf, stepFill } from 'astryx-skeuomorphic/scene';
import { BANK, CLEARING, GAP, LAY, ORB, PUFFBALL, SKY, WEATHER, SLIM } from './shaders.js';
/** The soft parts are drawn small: they have no sharp edge to lose. */
const SOFT_SCALE = 0.4;
/** Seconds between frames of drifting cloud. */
const DRIFT = 0.05;
/** How wide a gap a finger makes, and a mouse going by. */
const FINGER = 74;
const MOUSE = 44;
/** How far to draw before something flies through the gap, in pixels, and for how long it rests after, in seconds. */
const ROUSES = 150;
const RESTS = 8;
/** Hollow even over open sky. */
const GROOVES = new Set(['switch', 'segmented-control', 'calendar-range']);
const isMark = ({ target }) => target === 'checkbox-indicator' || target === 'radio-indicator';
const rgb = (color) => color.slice(0, 3);
/** How far the edge of a bank feathers out. Small ones have less to spare. */
const featherOf = ({ width, height }) => Math.max(2.5, Math.min(15, Math.min(width, height) * 0.11));
/** Where the sun is behind a chosen card: it looks over the top, near the far end. */
const orbOf = ({ x, y, width, height }) => {
    const size = Math.min(24, height * 0.34, width * 0.16);
    return [x + width - Math.max(size * 1.9, Math.min(64, width * 0.2)), y + size * 0.3, size];
};
/** A dialog, menu or toast. A card in a theme of its own is a layer to the scene too, but lies on the page. */
const isLayer = ({ el, target }) => el.dataset._skeuScene === 'layer' && ['dialog', 'drawer', 'popover', 'toast'].includes(target);
/** One with a canvas to itself, which ends at its box: a layer, or a card of this theme in a page of another. */
const isAlone = (shape) => isLayer(shape) || (shape.el.dataset._skeuScene === 'layer' && !shape.parent && shape.kind === 'sheet');
/** It has room left in it for its edge, but not where it meets the window's. */
const floating = (shape, frame) => {
    const { x, y, width, height, place, radii } = shape;
    const room = roomIn(shape);
    const [left, top] = [x + place[0], y + place[1]];
    const by = (gap) => (gap < 2 ? -60 : room);
    const [l, t, r, b] = [by(left), by(top), by(frame.windowWidth - left - width), by(frame.windowHeight - top - height)];
    const corners = radii.map(radius => Math.max(6, radius - room));
    return { ...shape, x: x + l, y: y + t, width: width - l - r, height: height - t - b, radii: corners };
};
const roomIn = ({ target }) => (target === 'drawer' ? 14 : target === 'dialog' ? 8 : 6);
/** What a part says, as weather: 1 all is well, 2 take care, 3 wrong. */
const STATES = { success: 1, warning: 2, error: 3 };
const stateOf = (shape) => {
    const status = statusOf(shape);
    return status ? STATES[status] : 0;
};
/** Whether there is only sky under a part, on the page or in a parting. */
const isOnSky = ({ parent }) => !parent || isParting(parent) || (parent.kind !== 'sheet' && isOnSky(parent));
/** A muted card is a parting in the clouds, not a bank. */
const isParting = ({ kind, target }) => kind === 'well' && target === 'card';
/** A ragged edge would make a crooked stick of these. */
const SLIMS = new Set(['slider-track', 'progress-bar-track', 'step-bar']);
/** What fills a groove stays inside it. */
const within = (shape, groove) => {
    if (!groove)
        return shape;
    const top = groove.y + 1.5;
    const height = groove.height - 3;
    const r = height / 2;
    return { ...shape, x: shape.x + 1.5, width: Math.max(0, shape.width - 3), y: top, height, radii: [r, r, r, r] };
};
/** Banks of cloud over open sky. A touch parts them, and they are slow to forget it. */
export const cumulus = kit => {
    const { gl, program, target, bindScreen, drawView, drawShape } = kit;
    const sky = program(SKY);
    const bank = program(BANK);
    const orb = program(ORB);
    const lay = program(LAY);
    const gap = program(GAP);
    const puffball = program(PUFFBALL);
    const clearing = program(CLEARING);
    const weather = program(WEATHER);
    const slim = program(SLIM);
    const soft = target();
    const [pageTrail, layerTrail] = [createTrail(kit), createTrail(kit)];
    /** Which layers it was drawn on. */
    let drawnOn = '';
    const held = new WeakSet();
    const chosen = new WeakMap();
    /** Birds by day, a shooting star by night. */
    let flight = [0, 0, 1, 0];
    let flown = -1;
    let rested = RESTS;
    let line = null;
    let waited = 0;
    let drawn = '';
    // A machine that cannot keep up lets the sky stand still between touches.
    let pace = 16;
    let isTired = false;
    let lastCall = 0;
    /** What has parted the clouds since the last frame. */
    const touchesOf = (frame) => {
        const touches = frame.strokes.map(({ isHeld, ...line }) => ({ ...line, amount: isHeld ? 1 : 0.5, radius: isHeld ? FINGER : MOUSE, wear: isHeld ? 0.03 : 0.004 }));
        for (const { x, y, age } of frame.taps) {
            if (age <= frame.dt)
                touches.push({ x0: x, y0: y, x1: x, y1: y, amount: 0.9, radius: FINGER, wear: 0.05 });
        }
        // A press squeezes the air out from under it, on both sides.
        for (const shape of frame.shapes) {
            const { el, kind, press, x, y, width, height } = shape;
            if (kind === 'sheet') {
                // The cloud clears from in front of the sun as a card is chosen.
                const is = shape.on > 0.5;
                if (is && chosen.get(el) === false) {
                    const [cx, cy, size] = orbOf(shape);
                    touches.push({ x0: cx, y0: cy, x1: cx, y1: cy, amount: 1, radius: size * 3.4, wear: 0.2 });
                }
                chosen.set(el, is);
            }
            if (kind !== 'key')
                continue;
            if (press > 0.5 && !held.has(el)) {
                held.add(el);
                const inset = Math.min(width, height) / 2;
                touches.push({ x0: x + inset, y0: y + height / 2, x1: x + width - inset, y1: y + height / 2, amount: 1, radius: height / 2 + 34, wear: 0.25 });
            }
            else if (press < 0.3)
                held.delete(el);
        }
        return touches;
    };
    /** Sends something along a line that has just been drawn, through the gap it left. */
    const rouse = (frame, dt) => {
        rested += dt;
        if (flown >= 0)
            flown += dt;
        if (flown > (frame.isDark ? 1 : 7))
            flown = -1;
        if (line && (line.still += dt) > 0.3)
            line = null;
        for (const { x0, y0, x1, y1 } of frame.strokes) {
            line ??= { x: x0, y: y0, still: 0 };
            line.still = 0;
            const [dx, dy] = [x1 - line.x, y1 - line.y];
            const far = Math.hypot(dx, dy);
            if (far < ROUSES)
                continue;
            if (rested > RESTS && flown < 0) {
                flight = [line.x, line.y, dx / far, dy / far];
                flown = 0;
                rested = 0;
            }
            line = null;
        }
    };
    return {
        draw(frame) {
            const { view, isPage } = frame;
            // Light behind a card is what choosing it does.
            const shapes = joinBands(frame.shapes).map(shape => (shape.kind === 'sheet' && shape.material === 'light' ? { ...shape, on: Math.max(shape.on, Math.min(1, shape.power)) } : shape));
            const clock = performance.now();
            const since = clock - lastCall;
            lastCall = clock;
            if (since < 1000)
                pace += (Math.min(since, 200) - pace) * 0.06;
            if (pace > 66)
                isTired = true;
            else if (pace < 40)
                isTired = false;
            waited += frame.dt;
            const trail = isPage ? pageTrail : layerTrail;
            if (!isPage) {
                // A trail is of one place. When other layers show, that place is gone.
                const on = frame.roots.map(({ x, el }) => `${Math.round(x)}:${el.className}`).join();
                if (on !== drawnOn)
                    trail.forget();
                drawnOn = on;
            }
            const touches = touchesOf(frame);
            /** The page's clouds drift. A layer's only move while they close, or while there is weather in it. */
            const isAwake = !frame.reducesMotion && (isPage || touches.length > 0 || trail.isOpen || shapes.some(({ target }) => target === 'field-status'));
            const isBusy = touches.length > 0 || (isPage && flown >= 0) || trail.quiet < 1.5 ||
                shapes.some(({ busy, press, hover, focus }) => busy > 0 || [press, hover, focus].some(v => v > 0 && v < 1));
            let sum = 0;
            for (const { x, y, width, height, on, id, color } of shapes)
                sum += (x + 3 * y + 7 * width + 11 * height + 97 * on + 31 * color[0]) * (1 + (id % 13));
            const now = [isPage, view.y, view.width, view.height, frame.dpr, frame.isDark, frame.ground, shapes.length, sum.toFixed(1)].join();
            if (frame.canKeep && isAwake && !isBusy && waited < DRIFT - 0.004 && now === drawn)
                return 'kept';
            drawn = now;
            trail.update(frame, Math.min(waited, 0.06), touches);
            if (isPage && !frame.reducesMotion)
                rouse(frame, Math.min(waited, 0.06));
            waited = 0;
            const shade = rgb(frame.token('--skeu-shade-cloud'));
            const shine = rgb(frame.token('--skeu-lining'));
            const over = () => {
                gl.enable(gl.BLEND);
                gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            };
            const drawBank = (shape) => {
                const feather = isAlone(shape) ? roomIn(shape) * 0.56 : featherOf(shape);
                const sun = orbOf(shape);
                if (shape.on > 0.01) {
                    orb.set({ u_orb: sun, u_shine: shine });
                    drawShape(orb, frame, shape, 90);
                }
                bank.set({ u_state: stateOf(shape), u_deep: isLayer(shape) ? 1 : 0, u_cast: isLayer(shape) ? 0.6 : isAlone(shape) ? 0.12 : 0.26, u_feather: feather, u_orb: sun });
                drawShape(bank, frame, isAlone(shape) ? floating(shape, frame) : shape, feather * 4 + 6);
            };
            // Sky and banks, small.
            soft.resize(view.width * SOFT_SCALE, view.height * SOFT_SCALE);
            for (const each of [sky, bank, clearing])
                trail.lend(each, 1);
            const plain = rgb(frame.token('--color-background-card'));
            const cloud = rgb(frame.ground);
            const heavens = { u_high: rgb(frame.token('--skeu-sky-high')), u_low: rgb(frame.token('--skeu-sky-low')) };
            gap.set({ u_shade: shade, u_plain: plain, ...heavens });
            slim.set({ u_plain: plain, ...heavens });
            clearing.set({ u_shade: shade, u_cloud: cloud, ...heavens });
            trail.lend(gap, 1);
            puffball.set({ u_shade: shade });
            bank.set({ u_shade: shade, u_shine: shine, u_plain: plain, u_beyond: heavens.u_low });
            soft.bind();
            gl.disable(gl.BLEND);
            sky.set({ u_cloud: cloud, u_shade: shade, ...heavens });
            drawView(sky, frame);
            over();
            // One with a sharp edge, or that lies on another part, is drawn at full size in its turn.
            const isSoft = (shape) => shape.target !== 'field-status' && (shape.kind === 'sheet' || isParting(shape)) && !shape.parent && isPage && shape.on < 0.01;
            /** Cloud heaped round it, then the hole. */
            const drawParting = (shape, isLast) => {
                if (!shape.parent) {
                    const by = featherOf(shape) * 0.8;
                    const radii = shape.radii.map(radius => radius + by);
                    drawBank({ ...shape, kind: 'sheet', color: frame.token('--color-background-card'), x: shape.x - by, y: shape.y - by, width: shape.width + 2 * by, height: shape.height + 2 * by, radii });
                }
                // A hole takes cover away, so that stars are drawn in it later.
                if (!isLast)
                    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
                clearing.set({ u_isAlone: isLast ? 1 : 0 });
                drawShape(clearing, frame, shape, 24);
                over();
            };
            for (const shape of shapes.filter(isSoft)) {
                if (isParting(shape))
                    drawParting(shape, false);
                else
                    drawBank(shape);
            }
            bindScreen();
            gl.disable(gl.BLEND);
            lay.texture('u_soft', soft.textures[0], 0);
            lay.set({ u_flight: flight, u_flown: isPage && !frame.reducesMotion ? flown : -1 });
            drawView(lay, frame);
            if (!isPage) {
                // Behind what opens above the page is the page, not more sky.
                gl.enable(gl.SCISSOR_TEST);
                gl.clearColor(0, 0, 0, 0);
                for (const { el, x, y, width, height } of frame.roots) {
                    if (el.hasAttribute('data-_skeu-region') || el.dataset._skeuScene !== 'layer' || !shapes.some(shape => shape.el === el && isAlone(shape)))
                        continue;
                    const px = (value) => Math.round(value * frame.dpr);
                    gl.scissor(px(x) - 1, gl.drawingBufferHeight - px(y + height) - 1, px(width) + 2, px(height) + 2);
                    gl.clear(gl.COLOR_BUFFER_BIT);
                }
                gl.disable(gl.SCISSOR_TEST);
            }
            over();
            const drawPuff = (shape) => {
                const [r, g, b] = shape.color;
                const most = Math.max(r, g, b, 0.01);
                const hue = most - Math.min(r, g, b);
                // Behind a coloured cloud is light of its colour, else the sun or the moon.
                const beyond = hue > 0.12 ? [r, g, b].map((v, i) => 0.55 * (v / most) + 0.45 * shine[i]) : shine;
                puffball.set({
                    u_glow: shape.material === 'light' ? Math.min(1.6, shape.power ** 0.5) : 0, u_shine: beyond,
                    u_isLight: hue < 0.06 && shape.kind === 'key' ? 1 : 0, u_isWisp: shape.target === 'chip' ? 1 : 0,
                });
                drawShape(puffball, frame, shape, 18);
            };
            const drawTrail = (shape) => {
                slim.set({ u_isFill: 1 });
                drawShape(slim, frame, shape, 2);
            };
            /** The colour of what a part says, for the field and for its message. */
            const lightFor = (shape) => rgb(frame.token(`--color-${statusOf(shape) ?? 'success'}-muted`));
            let track = null;
            for (const shape of shapes) {
                if (shape.target === 'field-status') {
                    weather.set({ u_state: stateOf(shape), u_light: lightFor(shape) });
                    drawShape(weather, frame, shape, 0);
                }
                else if (shape.kind === 'sheet') {
                    if (!isSoft(shape))
                        drawBank(shape);
                }
                else if (isParting(shape)) {
                    if (!isSoft(shape))
                        drawParting(shape, true);
                }
                else if (SLIMS.has(shape.target)) {
                    if (shape.target === 'slider-track')
                        track = shape;
                    slim.set({ u_isFill: 0 });
                    drawShape(slim, frame, shape, 2);
                    const full = shape.target === 'step-bar' ? stepFill(shape) : 0;
                    if (full > 0.02)
                        drawTrail({ ...within(shape, shape), width: Math.max(shape.height, (shape.width - 3) * full), color: frame.token('--color-accent') });
                }
                else if (shape.kind === 'well') {
                    gap.set({ u_light: lightFor(shape), u_state: isMark(shape) ? 0 : stateOf(shape), u_isMist: shape.height > 27 && !isMark(shape) && !GROOVES.has(shape.target) && isOnSky(shape) ? 1 : 0 });
                    drawShape(gap, frame, isMark(shape) ? shape : { ...shape, on: shape.target === 'switch' ? shape.on : 0 }, 8);
                }
                else if (shape.kind === 'fill') {
                    drawTrail(within(shape, shape.target === 'slider-fill' ? track : shape.parent));
                }
                else
                    drawPuff(shape);
            }
            return isAwake && (isBusy || !isTired);
        },
    };
};

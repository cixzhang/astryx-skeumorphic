import { createTrail, statusOf } from 'astryx-skeuomorphic/scene';
import { BANK, GAP, LAY, PUFFBALL, SKY } from './shaders.js';
/** The soft parts are drawn small: they have no sharp edge to lose. */
const SOFT_SCALE = 0.4;
/** Seconds between frames of drifting cloud. */
const DRIFT = 0.05;
/** How wide a gap a finger makes, and a mouse going by. */
const FINGER = 74;
const MOUSE = 44;
const isMark = ({ target }) => target === 'checkbox-indicator' || target === 'radio-indicator';
const rgb = (color) => color.slice(0, 3);
/** How far the edge of a bank feathers out. Small ones have less to spare. */
const featherOf = ({ width, height }) => Math.max(2.5, Math.min(15, Math.min(width, height) * 0.11));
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
    const lay = program(LAY);
    const gap = program(GAP);
    const puffball = program(PUFFBALL);
    const soft = target();
    const trail = createTrail(kit);
    const held = new WeakSet();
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
        for (const { el, kind, press, x, y, width, height } of frame.shapes) {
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
    return {
        draw(frame) {
            const { view, shapes, isPage } = frame;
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
            const touches = isPage ? touchesOf(frame) : [];
            const isBusy = touches.length > 0 || (isPage && trail.quiet < 1.5) ||
                shapes.some(({ busy, press, hover, focus }) => busy > 0 || [press, hover, focus].some(v => v > 0 && v < 1));
            let sum = 0;
            for (const { x, y, width, height, on, id, color } of shapes)
                sum += (x + 3 * y + 7 * width + 11 * height + 97 * on + 31 * color[0]) * (1 + (id % 13));
            const now = [isPage, view.y, view.width, view.height, frame.dpr, frame.isDark, frame.ground, shapes.length, sum.toFixed(1)].join();
            if (frame.canKeep && isPage && !frame.reducesMotion && !isBusy && waited < DRIFT - 0.004 && now === drawn)
                return 'kept';
            drawn = now;
            if (isPage)
                trail.update(frame, Math.min(waited, 0.06), touches);
            waited = 0;
            const shade = rgb(frame.token('--skeu-shade-cloud'));
            const over = () => {
                gl.enable(gl.BLEND);
                gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            };
            const drawBank = (shape) => {
                const isLayer = shape.el.dataset.skeuScene === 'layer' || shape.target === 'toast';
                const feather = featherOf(shape);
                bank.set({ u_isLayer: isLayer, u_feather: feather });
                drawShape(bank, frame, shape, isLayer ? 0 : feather * 4 + 6);
            };
            // Sky and banks, small.
            soft.resize(view.width * SOFT_SCALE, view.height * SOFT_SCALE);
            for (const each of [sky, bank])
                trail.lend(each, 1, isPage);
            gap.set({ u_shade: shade });
            trail.lend(gap, 1, isPage);
            puffball.set({ u_shade: shade });
            bank.set({ u_shade: shade, u_lining: rgb(frame.token('--skeu-lining')) });
            soft.bind();
            gl.disable(gl.BLEND);
            sky.set({
                u_high: rgb(frame.token('--skeu-sky-high')), u_low: rgb(frame.token('--skeu-sky-low')),
                u_cloud: rgb(frame.ground), u_shade: shade,
            });
            drawView(sky, frame);
            over();
            // One with a sharp edge, or that lies on another part, is drawn at full size in its turn.
            const isSoft = (shape) => shape.kind === 'sheet' && !shape.parent && isPage;
            shapes.filter(isSoft).forEach(drawBank);
            bindScreen();
            gl.disable(gl.BLEND);
            lay.texture('u_soft', soft.textures[0], 0);
            drawView(lay, frame);
            over();
            const drawPuff = (shape) => drawShape(puffball, frame, shape, 16);
            let track = null;
            for (const shape of shapes) {
                if (shape.kind === 'sheet') {
                    if (!isSoft(shape))
                        drawBank(shape);
                }
                else if (shape.kind === 'well') {
                    if (shape.target === 'slider-track')
                        track = shape;
                    drawShape(gap, frame, isMark(shape) || statusOf(shape) ? shape : { ...shape, on: shape.target === 'switch' ? shape.on : 0 }, 3);
                }
                else if (shape.kind === 'fill') {
                    drawPuff(within(shape, shape.target === 'slider-fill' ? track : shape.parent));
                }
                else
                    drawPuff(shape);
            }
            return isPage && !frame.reducesMotion && (isBusy || !isTired);
        },
    };
};

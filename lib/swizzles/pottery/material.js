import { BEAD, GROUND, HOLLOW, PLATE, TILE } from './shaders.js';
const linear = ([r, g, b]) => [r, g, b].map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
/** How far each kind of tile stands above the surface, in CSS pixels. */
const HEIGHTS = { button: 2, 'toggle-button': 2 };
/** Width of a plate's rim. The theme's card padding leaves this much clear. */
const RIM = 15;
const PAINTED = new Set(['primary', 'destructive']);
/** How much of a step's bar is full, from 0 to 1, while Core animates it. */
function stepFill({ el }) {
    const { transform } = getComputedStyle(el, '::before');
    return transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).a;
}
/** What is left of a tile's travel, read from the transform that moves it. */
function heightOf(shape) {
    if (shape.isDisabled)
        return 0;
    const full = HEIGHTS[shape.target];
    if (!full)
        return 1 - 0.6 * shape.press;
    const { transform } = getComputedStyle(shape.el);
    return transform === 'none' ? full : full - new DOMMatrixReadOnly(transform).m42;
}
/** Thin white porcelain, pierced and glazed over, so light comes through. */
export const linglong = kit => {
    const { gl, program, bindScreen, drawView, drawShape } = kit;
    const ground = program(GROUND);
    const plate = program(PLATE);
    const tile = program(TILE);
    const hollow = program(HOLLOW);
    const bead = program(BEAD);
    const drawPlate = (frame, shape) => {
        const isPlate = shape.target === 'card';
        plate.set({
            u_rim: isPlate ? RIM : 0,
            u_pierced: isPlate ? 1 : 0,
            u_line: isPlate ? shape.on : 0,
        });
        drawShape(plate, frame, shape, 26);
    };
    const drawHollow = (frame, shape, fill, accent) => {
        const isTrack = shape.target === 'slider-track' || shape.target === 'progress-bar-track';
        const isStep = shape.target === 'step-bar';
        const isSwitch = shape.target === 'switch';
        const isTall = shape.height > shape.width;
        const [long, across] = isTall ? [shape.height, shape.width] : [shape.width, shape.height];
        let span = [0, 0];
        let row = 0;
        if (isTrack || isStep) {
            row = Math.max(3, Math.round((long - 8) / 9.5));
            const start = !fill ? -long / 2 : isTall ? shape.y + shape.height / 2 - fill.y - fill.height : fill.x - shape.x - shape.width / 2;
            const length = fill ? (isTall ? fill.height : fill.width) : isStep ? long * stepFill(shape) : 0;
            span = length > 0.5 ? [start, start + length] : [1e4, -1e4];
            // Full from the very end, so the first and last grains count.
            if (start < 1 - long / 2)
                span[0] -= 20;
            if (start + length > long / 2 - 1)
                span[1] += 20;
        }
        if (isSwitch) {
            row = 4;
            span = shape.on > 0.5 ? [-1e4, 1e4] : [1e4, -1e4];
        }
        hollow.set({
            u_row: row,
            u_size: [isSwitch ? 1.9 : 1.95, across * (isSwitch ? 0.25 : 0.33)],
            u_span: span,
            u_isTall: isTall,
            u_wash: isTrack || isStep ? 0 : ['switch', 'checkbox-indicator', 'radio-indicator'].includes(shape.target) ? shape.on : 0,
            u_tint: isSwitch ? [0.8, 0.88, 0.95] : fill ? linear(fill.color) : accent,
        });
        drawShape(hollow, frame, shape, 3);
    };
    const draw = (frame) => {
        const { shapes } = frame;
        const accent = linear(frame.token('--color-accent'));
        const fillOf = new Map();
        for (const shape of shapes) {
            if (shape.kind !== 'fill')
                continue;
            const track = shape.parent?.target === 'progress-bar-track'
                ? shape.parent
                : shapes.find(({ target, el }) => target === 'slider-track' && el.nextElementSibling?.contains(shape.el));
            if (track)
                fillOf.set(track, shape);
        }
        bindScreen();
        gl.disable(gl.BLEND);
        ground.set({ u_ground: frame.ground.slice(0, 3), u_sceneWidth: frame.sceneWidth });
        drawView(ground, frame);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        for (const each of [plate, tile, hollow])
            each.set({ u_cobalt: accent });
        for (const shape of shapes) {
            if (shape.kind === 'sheet')
                drawPlate(frame, shape);
            else if (shape.kind === 'well')
                drawHollow(frame, shape, fillOf.get(shape), accent);
            else if (shape.kind === 'key') {
                tile.set({ u_height: heightOf(shape), u_wash: shape.target === 'button' && PAINTED.has(shape.el.dataset.variant ?? '') });
                drawShape(tile, frame, shape, 12);
            }
            else if (shape.kind === 'knob')
                drawShape(bead, frame, shape, 14);
        }
        return false;
    };
    return { draw };
};

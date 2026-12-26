import { BEAD, GROUND, HOLLOW, PLATE, TILE } from './shaders.js';
const linear = ([r, g, b]) => [r, g, b].map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
const hex = (color) => [1, 3, 5].map(at => parseInt(color.slice(at, at + 2), 16) / 255).concat(1);
/** How far each kind of tile stands above the surface, in CSS pixels. */
const HEIGHTS = { button: 2, 'toggle-button': 2 };
/** Width of a plate's rim. The theme's card padding leaves this much clear. */
const RIM = 15;
/** Clear glazes that go into the grains, as light shows them. */
const GLAZES = {
    coral: ['#f0694c', '#f39a86'],
    sky: ['#3f9fdc', '#58bfb0'],
    amber: ['#f0a92c', '#f0ca62'],
    jade: ['#34ad82', '#86c26a'],
    cobalt: ['#4a72dc', '#74a5ea'],
};
/** One to a plate, with a paler neighbour of it in the outer two grains. */
const PAIRS = Object.values(GLAZES).map(pair => pair.map(color => linear(hex(color))));
/** Where the light behind stands, as a share of the window's height. */
const LIGHT_AT = 0.42;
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
    const drawPlate = (frame, shape, index) => {
        const [middle, beside] = PAIRS[index % PAIRS.length];
        const isPlate = shape.target === 'card';
        plate.set({
            u_rim: isPlate ? RIM : 0,
            u_pierced: isPlate ? 1 : 0,
            u_line: isPlate ? shape.on : 0,
            u_middle: middle,
            u_beside: beside,
        });
        drawShape(plate, frame, shape, 26);
    };
    const drawHollow = (frame, shape, fill, accent) => {
        const isTrack = shape.target === 'slider-track' || shape.target === 'progress-bar-track';
        const isStep = shape.target === 'step-bar';
        const isTall = shape.height > shape.width;
        const long = isTall ? shape.height : shape.width;
        let span = [0, 0];
        if (fill) {
            const start = isTall ? shape.y + shape.height / 2 - fill.y - fill.height : fill.x - shape.x - shape.width / 2;
            span = [start, start + (isTall ? fill.height : fill.width)];
        }
        else if (isStep)
            span = [-long / 2, long * (stepFill(shape) - 0.5)];
        hollow.set({
            u_filled: isTrack || isStep,
            u_span: span,
            u_isTall: isTall,
            u_wash: ['switch', 'checkbox-indicator', 'radio-indicator'].includes(shape.target) ? shape.on : 0,
            u_tint: fill ? linear(fill.color) : accent,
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
        // The page's place in the window is all the light depends on.
        const top = gl.canvas.getBoundingClientRect().top - frame.view.y;
        const light = [frame.sceneWidth / 2, innerHeight * LIGHT_AT - top, Math.min(150, Math.max(85, innerHeight * 0.14))];
        for (const each of [plate, tile, hollow, bead])
            each.set({ u_cobalt: accent, u_light: light, u_still: frame.reducesMotion });
        let plates = 0;
        for (const shape of shapes) {
            if (shape.kind === 'sheet')
                drawPlate(frame, shape, shape.target === 'card' ? plates++ : 0);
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

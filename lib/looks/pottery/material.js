import { statusOf, stepFill } from 'astryx-skeuomorphic/scene';
import { BEAD, FRET, GROUND, HOLLOW, PLATE, STROKE, TILE } from './shaders.js';
const linear = ([r, g, b]) => [r, g, b].map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
const hex = (color) => [1, 3, 5].map(at => parseInt(color.slice(at, at + 2), 16) / 255).concat(1);
/** How far each kind of tile stands above the surface, in CSS pixels. */
const HEIGHTS = { button: 2, 'toggle-button': 2 };
/** Width of a plate's rim. The theme's card padding leaves this much clear. */
const RIM = 15;
/** The narrowest that still holds a sprig. With less clear than this, as under a picture, the plate has none. */
const LEAST_RIM = 9;
/** A rim ends in a step, which what lies on the plate keeps off. */
const STEP = 5;
/** The glaze in a plate's grains: clear on white, else the plate's own colour. */
const CLEAR = '#f2f7f6';
const CLEAR_BY_DAY = '#f0f4fb';
const GLAZES = {
    yellow: '#e3dec2',
    orange: '#e4cab4',
    red: '#debdb8',
    pink: '#e2c4c4',
    purple: '#c8c4db',
    blue: '#b7c9db',
    cyan: '#b8d2d8',
    teal: '#b5d3cb',
    green: '#c3d4bd',
    gray: '#cfd6d6',
};
/** Width of one repeat of the fret under the tabs. */
const REPEAT = 8;
/** Where the light behind stands, as a share of the window's height. */
const LIGHT_AT = 0.42;
const CHOOSABLE = new Set(['switch', 'checkbox-indicator', 'radio-indicator']);
/** The scene eases a choice slowly at the end; light is all there by 0.1s. */
const comeUp = (on) => Math.min(1, on * 1.35);
const isSame = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 0.02);
/** Light through a fill: plain for the accent, else a pale glaze of its hue. */
const lightOf = (color, accent) => {
    if (isSame(color, accent))
        return [1, 1, 1];
    const rgb = color.slice(0, 3);
    const most = Math.max(...rgb, 0.01);
    if (Math.min(...rgb) / most > 0.75)
        return [0.72, 0.68, 0.64];
    return linear(rgb.map(v => 0.76 + (0.2 * v) / most));
};
/** A status colour as a glaze, by day: greyed as much as the accent is. */
const inkOf = (color, accent) => {
    const rgb = linear(color);
    if (isSame(color, accent))
        return rgb;
    const grey = 0.21 * rgb[0] + 0.72 * rgb[1] + 0.07 * rgb[2];
    return rgb.map(v => (v * 0.62 + grey * 0.38) * 1.1);
};
/** Clear or white, so its words are dark. */
const isPale = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b > 0.6;
/** Light through a part of an app's own. White, black or grey does not colour it. */
const tintOf = (color, accent) => {
    const rgb = color.slice(0, 3);
    return isSame(color, accent) || Math.max(...rgb) - Math.min(...rgb) < 0.08 ? [1, 1, 1] : lightOf(color, accent).map(v => v ** 2.6);
};
/** Twice the light looks half as strong again, and too much would wash the glaze out. */
const strength = (power) => Math.min(1.3, power ** 0.4);
/** What is left of a tile's travel, read from the transform that moves it. */
function heightOf(shape) {
    if (shape.isDisabled)
        return 0;
    const full = HEIGHTS[shape.target];
    if (shape.target === 'calendar-day')
        return 1.6 * (1 - 0.6 * shape.press);
    if (!full)
        return 1 - 0.6 * shape.press;
    const { transform } = getComputedStyle(shape.el);
    return transform === 'none' ? full : full - new DOMMatrixReadOnly(transform).m42;
}
/**
 * Each day has its own piece of the groove between two dates. A week of it is
 * one hollow, and lies under the days. Days of the months before and after are
 * only written on the plate; their dates are all that tells them apart.
 */
function layCalendar(shapes) {
    if (!shapes.some(({ target }) => target.startsWith('calendar-')))
        return shapes;
    const out = [];
    let groove = null;
    const outside = new Set();
    const grids = new Set(shapes.filter(({ target }) => target === 'calendar-day').map(({ el }) => el.closest('[role="grid"]')));
    for (const grid of grids) {
        let isInside = false;
        for (const day of grid?.querySelectorAll('[data-date]') ?? []) {
            if (day.getAttribute('data-date').endsWith('-01'))
                isInside = !isInside;
            if (!isInside)
                outside.add(day);
        }
    }
    for (const shape of shapes) {
        if (shape.target !== 'calendar-range') {
            if (shape.kind !== 'well' || !outside.has(shape.el))
                out.push(shape);
        }
        else if (groove && Math.abs(groove.y - shape.y) < 1 && Math.abs(groove.x + groove.width - shape.x) < 4) {
            groove.width = shape.x + shape.width - groove.x;
            groove.radii = [groove.radii[0], shape.radii[1], shape.radii[2], groove.radii[3]];
        }
        else
            out.push((groove = { ...shape }));
    }
    return out;
}
/** Thin white porcelain, pierced and glazed over, so light comes through. */
export const linglong = kit => {
    const { gl, program, bindScreen, drawView, drawShape } = kit;
    const ground = program(GROUND);
    const plate = program(PLATE);
    const tile = program(TILE);
    const hollow = program(HOLLOW);
    const bead = program(BEAD);
    const fret = program(FRET);
    const stroke = program(STROKE);
    tile.set({ u_tint: [1, 1, 1] });
    const drawPlate = (frame, shape) => {
        const isPlate = shape.target === 'card' || shape.target === 'dialog';
        const width = isPlate ? Math.min(RIM, shape.room - STEP) : 0;
        const rim = width < LEAST_RIM ? 0 : width;
        plate.set({
            u_rim: rim,
            u_pierced: rim ? 1 : 0,
            u_line: isPlate ? shape.on : 0,
            u_lit: shape.material === 'light' ? Math.min(1, 0.85 * strength(shape.power)) : 0,
            u_tint: linear(hex(GLAZES[shape.el.dataset.variant ?? ''] ?? (frame.isDark ? CLEAR : CLEAR_BY_DAY))),
        });
        drawShape(plate, frame, shape, 26);
    };
    const drawHollow = (frame, shape, fill, accent, isDark) => {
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
        const isGroove = shape.target === 'calendar-range';
        const isDimple = shape.target === 'calendar-day';
        const glow = isGroove ? 0.72 : CHOOSABLE.has(shape.target) ? comeUp(shape.on) : 0;
        hollow.set({
            u_filled: isTrack || isStep,
            u_span: span,
            u_isTall: isTall,
            u_glow: glow,
            u_ink: inkOf(fill?.color ?? accent, accent),
            u_tint: fill ? lightOf(fill.color, accent) : [1, 1, 1],
            // After dark the small marks are the brightest and long fills softer.
            u_power: isDark ? (isGroove ? 0.16 : glow ? 1 : 0.68) : 1.8,
            u_pale: isGroove,
        });
        // So many dimples have to be faint ones.
        const opacity = shape.opacity * (isDimple ? 0.5 + 0.5 * shape.hover : 1);
        // Cut into the dark table itself, it has to go deeper than in a plate to show.
        const color = isDark && !shape.parent ? shape.color.map((v, i) => (i < 3 ? v * 0.5 : v)) : shape.color;
        drawShape(hollow, frame, { ...shape, color, opacity }, glow ? 12 : 3);
    };
    /** Progress is one length of glazed porcelain lying in its groove, with the light coming through it. */
    const drawLength = (frame, groove, fill, accent) => {
        drawHollow(frame, groove, undefined, accent, frame.isDark);
        if (!fill)
            return;
        const gap = 1.5, height = groove.height - 2 * gap, r = height / 2;
        const left = Math.max(fill.x, groove.x + gap);
        const width = Math.min(fill.x + fill.width, groove.x + groove.width - gap) - left;
        if (width < 1)
            return;
        tile.set({
            u_height: 0.6, u_wash: 0, u_lit: 1, u_pale: 0, u_power: frame.isDark ? 0.9 : 1.35,
            u_tint: lightOf(fill.color, accent).map(v => v ** 2.6),
        });
        // A status colour as a glaze is as grey as the accent is.
        const [red, green, blue] = fill.color;
        const grey = 0.3 * red + 0.59 * green + 0.11 * blue;
        const glaze = [red, green, blue].map(v => v * 0.6 + (grey + 0.06) * 0.4);
        const color = isSame(fill.color, accent) ? fill.color : [glaze[0], glaze[1], glaze[2], fill.color[3]];
        drawShape(tile, frame, { ...fill, color, x: left, y: groove.y + gap, width: Math.max(width, height), height, radii: [r, r, r, r] }, 8);
        tile.set({ u_tint: [1, 1, 1] });
    };
    /**
     * As many whole keys as a rail has room for, in the middle of it, and where
     * they start: their left end and foot, on whole pixels so they stay crisp.
     */
    const keysOf = (frame, { x, y, width, height }) => {
        const count = Math.max(0, Math.floor((width - 2) / REPEAT));
        const start = x + (width - count * REPEAT + 1) / 2;
        return { count, origin: [start, y + height - 1].map(at => Math.round(at * frame.dpr) / frame.dpr) };
    };
    const drawBand = (frame, list) => {
        // Tabs that scroll keep their CSS look, whose pattern has its own start.
        const isPlain = !frame.shapes.some(({ target, parent }) => target === 'tab-indicator' && parent === list);
        const { origin, count } = keysOf(frame, list);
        fret.set({ u_origin: origin, u_span: [origin[0], origin[0] + count * REPEAT - 1], u_open: 0, u_plain: isPlain || count < 1 });
        drawShape(fret, frame, list, 3);
    };
    const drawPainted = (frame, tab) => {
        if (!tab.parent || tab.opacity <= 0)
            return;
        const { origin, count } = keysOf(frame, tab.parent);
        // As many keys as the label is long, or one more, where they stand most nearly under its middle.
        const middle = (tab.x + (tab.width + 1) / 2 - origin[0]) / REPEAT;
        const least = Math.ceil((tab.width + 4) / REPEAT);
        const [{ from, long }] = [least, least + 1].map(keys => {
            const long = Math.min(count, keys);
            const from = Math.min(count - long, Math.max(0, Math.round(middle - long / 2)));
            return { from, long, miss: Math.abs(from + long / 2 - middle) };
        }).sort((a, b) => a.miss - b.miss);
        fret.set({ u_origin: origin, u_span: [origin[0] + from * REPEAT, origin[0] + (from + long) * REPEAT - 1], u_open: 1, u_plain: 0 });
        drawShape(fret, frame, tab, 22);
    };
    const draw = (frame) => {
        const shapes = layCalendar(frame.shapes);
        const accent = frame.token('--color-accent');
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
        /** Stands the light at its place in the window, from where the scene's corner is there. */
        const light = ([left, top]) => {
            const { windowWidth: width, windowHeight: height } = frame;
            const u_light = [width / 2 - left, height * LIGHT_AT - top, Math.min(150, Math.max(85, height * 0.14))];
            for (const each of [plate, tile, hollow, bead, fret])
                each.set({ u_cobalt: linear(accent), u_light, u_still: frame.reducesMotion });
        };
        light(frame.place);
        let place = frame.place;
        for (const shape of shapes) {
            // A dialog and a scroller drawn side by side are at places of their own.
            if (shape.place.some((at, i) => at !== place[i])) {
                place = shape.place;
                light(place);
            }
            if (shape.target === 'tab-list')
                drawBand(frame, shape);
            else if (shape.target === 'field-status') {
                stroke.set({ u_ink: linear(frame.token(`--color-border-${statusOf(shape) ?? 'error'}`)), u_isRtl: shape.el.matches(':dir(rtl)') });
                drawShape(stroke, frame, shape, 2);
            }
            else if (shape.target === 'chip') {
                // A sliver of glazed porcelain. A plain one is left white.
                tile.set({ u_height: 0.7, u_wash: 0, u_lit: 0, u_pale: 1, u_power: 0 });
                const plain = shape.el.dataset.color ?? shape.el.dataset.variant ?? 'default';
                drawShape(tile, frame, /default|neutral|gray/.test(plain) ? { ...shape, color: frame.token('--skeu-key') } : shape, 8);
            }
            else if (shape.kind === 'sheet')
                drawPlate(frame, shape);
            else if (shape.target === 'progress-bar-track')
                drawLength(frame, shape, fillOf.get(shape), accent);
            else if (shape.kind === 'well')
                drawHollow(frame, shape, fillOf.get(shape), accent, frame.isDark);
            else if (shape.kind === 'key') {
                if (shape.target === 'tab-indicator') {
                    drawPainted(frame, shape);
                    continue;
                }
                const variant = shape.target === 'button' ? shape.el.dataset.variant ?? '' : '';
                const isLight = shape.material === 'light';
                // An app's own dark key stays dark when it is on, as its words are pale.
                const isOwnDark = shape.on > 0 && shape.el.matches('[data-skeu-shape]') && !isPale(shape.color) && !isSame(shape.color, frame.token('--skeu-key'));
                const isPrimary = shape.material === 'accent' || (isLight && !isPale(shape.color)) || isOwnDark;
                const isDay = shape.target === 'calendar-day';
                tile.set({
                    u_height: heightOf(shape),
                    u_wash: isPrimary || variant === 'destructive',
                    // By day so small a tile would be mostly edge.
                    u_lit: isPrimary || isLight ? 1 : comeUp(shape.on) * (isDay && !frame.isDark ? 0.8 : 1),
                    // White is written on the warning glaze by day as well.
                    u_pale: !isPrimary && (frame.isDark || variant !== 'destructive'),
                    // By day white is written on it, so its middle stays deep.
                    u_power: (frame.isDark ? (isPrimary ? 1 : 0.78) : 1.35) * (isLight ? strength(shape.power) : 1),
                    u_tint: isLight ? tintOf(shape.color, accent) : [1, 1, 1],
                });
                // A chosen day is a white piece with light in it, not a painted one.
                drawShape(tile, frame, isDay ? { ...shape, color: frame.token('--skeu-key') } : shape, 12);
            }
            else if (shape.kind === 'knob')
                drawShape(bead, frame, shape, 14);
        }
        return false;
    };
    return { draw };
};

import { parseColor, statusOf } from 'astryx-skeuomorphic/scene';
import { createLightMap } from './light.js';
import { PLATE, CAP, GLOW, GRIP, HOUSING, METER, PANE, SEAT, WELL } from './shaders.js';
/** Lamp colours in linear light. Turned up, each goes pale at its core. */
const AMBER = [1, 0.135, 0.006];
const RED = [1, 0.03, 0.012];
const GREEN = [0.09, 1, 0.17];
const CYAN = [0.04, 0.42, 0.75];
const YELLOW = [1, 0.27, 0.01];
const PALE = [0.55, 0.5, 0.45];
const VIOLET = [0.4, 0.2, 0.85];
const TINTS = {
    blue: CYAN, cyan: CYAN, teal: [0.03, 0.62, 0.42], green: GREEN, success: GREEN, info: CYAN,
    pink: [1, 0.07, 0.06], red: RED, error: RED, yellow: YELLOW, warning: YELLOW, gray: PALE, purple: VIOLET,
};
/** How bright a lit plate looks in each colour, for black words to read equally well on it. */
const FACES = { error: 2.9, warning: 1.9, success: 0.95 };
/** How many cells turn red on a bar that has failed. */
const STUCK = 4;
const isStuck = ({ target, el }) => target === 'progress-bar-fill' && el.dataset.variant === 'error';
/** Any colour as the lamp that would give it: in linear light, and purer, as a lamp has no white in it. */
function lampIn(color) {
    const light = color.slice(0, 3).map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    const most = Math.max(...light, 0.001);
    // White stays white: with nothing left in it there is no colour to show.
    const least = Math.min(...light) * (Math.min(...light) / most > 0.8 ? 0 : 0.85);
    return light.map(c => (c - least) / (most - least));
}
/** How bright a lamp of this colour has to be: blue and red look dimmer than green at one power. */
const evenly = ([r, g, b]) => 0.3 / (0.3 + 0.35 * r + 0.8 * g + 0.12 * b);
/** What burns behind a part, and how brightly, given its state now. */
function lampOf(shape) {
    const { target, el, press, hover } = shape;
    // The state itself, not `shape.on`: a lamp has its own rise and fall.
    const on = Number(el.matches('[data-checked],[data-selected]:not([data-selected="false"]),[aria-pressed="true"]'));
    const variant = el.dataset.variant ?? '';
    if (shape.isDisabled)
        return { color: AMBER, level: 0 };
    if (shape.material === 'light') {
        const color = lampIn(shape.color);
        const level = evenly(color) * shape.power;
        // So wide a lamp is a lit panel, and what is on it still has to be read.
        return { color, level: shape.kind === 'sheet' ? 0.1 * level : 2.4 * level * (1 + 0.3 * hover + 1.2 * press) };
    }
    switch (target) {
        case 'card':
        case 'banner': {
            const name = el.dataset.status ?? variant;
            const isPressable = el.matches('.astryx-selectable-card,.astryx-clickable-card');
            return {
                color: TINTS[name] ?? AMBER,
                level: (shape.material === 'accent' ? 0.05 : target === 'banner' ? 0.04 : TINTS[name] ? 0.013 : 0.0045) + 0.016 * on + (isPressable ? 0.012 * hover + 0.05 * press : 0),
            };
        }
        case 'button':
            if (shape.material === 'accent')
                return { color: AMBER, level: 2.1 + 0.6 * hover + 2.4 * press };
            if (variant === 'destructive')
                return { color: RED, level: 2.1 + 0.6 * hover + 2.4 * press };
            // Its legend stays lit, so what is behind it stays dark.
            if (variant === 'ghost')
                return { color: AMBER, level: 0.012 + 0.03 * hover + 0.25 * press };
            return { color: AMBER, level: 0.028 + 0.075 * hover + 3.6 * press };
        case 'toggle-button':
            return { color: GREEN, level: Math.max(0.012 + 0.05 * hover + 0.7 * press, on * (1.05 + 0.25 * hover)) };
        case 'segmented-control-item':
            return { color: AMBER, level: 2 + 0.4 * hover };
        case 'pagination-item':
            return { color: AMBER, level: 1.7 + 0.4 * hover + 2 * press };
        case 'kbd-key':
            return { color: AMBER, level: 0.02 };
        case 'switch':
            return { color: GREEN, level: 0.004 + 1.1 * on };
        case 'checkbox-indicator':
        case 'radio-indicator':
            return { color: AMBER, level: 0.004 + 0.03 * hover + 1.7 * on };
        case 'segmented-control':
            return { color: AMBER, level: 0.006 };
        case 'slider-thumb':
            return { color: AMBER, level: 1.1 + 0.8 * hover + 1.6 * press };
        case 'switch-thumb':
            return { color: GREEN, level: 0 };
        case 'slider-fill':
            return { color: AMBER, level: 1.7 };
        case 'progress-bar-fill':
            // What got done stays done. Only the cells where it stopped turn red.
            if (variant === 'error')
                return { color: GREEN, level: 1.15 };
            return { color: variant === 'accent' || variant === 'neutral' ? GREEN : TINTS[variant] ?? GREEN, level: 1.15 };
        case 'field-status':
            return { color: TINTS[statusOf(shape) ?? 'error'], level: 0.3 };
        default: {
            // A field that is wrong or right is a warning lamp.
            const status = statusOf(shape);
            if (status && shape.kind === 'well')
                return { color: TINTS[status], level: 0.03 + 0.01 * hover + 0.03 * shape.focus };
            // A readout: a trace of its own light, more while it is being written in.
            return { color: AMBER, level: 0.004 + 0.006 * hover + 0.016 * shape.focus };
        }
    }
}
/** What an app says gives off light, and draws itself. */
const SHINES = '[data-skeu-material="light"]:not([data-skeu-shape],[data-_skeu-box])';
/** Lights drawn in CSS, which still have to shine on what is around them. */
const SMALL_LAMPS = [
    '.astryx-status-dot', '.astryx-heading', '.astryx-tab-indicator', '.astryx-chat-send-button',
    '.astryx-calendar-day[data-selected]',
    SHINES,
    '.astryx-step:is([data-progress="completed"],[data-progress="in-progress"]) .astryx-step-bar',
].join();
/**
 * Powder coat: the slope of a fine, rounded grain, in red and green. Baked
 * once, and it tiles every 256 CSS pixels.
 */
function paintTooth(context, size) {
    const cells = 256;
    let seed = 7;
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const lattice = Float32Array.from({ length: cells * cells }, random);
    const height = (x, y) => {
        const [i, j] = [Math.floor(x), Math.floor(y)];
        const [u, v] = [x - i, y - j].map(t => t * t * (3 - 2 * t));
        const at = (a, b) => lattice[(((b % cells) + cells) % cells) * cells + (((a % cells) + cells) % cells)];
        return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
    };
    const image = context.createImageData(size, size);
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const [px, py] = [(x / size) * cells, (y / size) * cells];
            const here = height(px, py);
            const at = (y * size + x) * 4;
            image.data[at] = 128 + (here - height(px + 0.8, py)) * 63.5;
            image.data[at + 1] = 128 + (here - height(px, py + 0.8)) * 63.5;
            image.data[at + 3] = 255;
        }
    }
    context.putImageData(image, 0, 0);
}
/** Lamps come up at once and die away over about half a second. */
const RISE = 0.03;
const FALL = 0.16;
/**
 * A console in a dark room. Lamps are drawn into a light map first; then the
 * housing, frames, glass and grips are lit from it, so one switch changes the
 * light on everything near it.
 */
export const controlRoom = kit => {
    const { gl, program, paintTexture, bindScreen, drawView, drawShape } = kit;
    const light = createLightMap(kit);
    const tooth = paintTexture(512, paintTooth);
    const glow = program(GLOW);
    const housing = program(HOUSING);
    const pane = program(PANE);
    const plate = program(PLATE);
    const seat = program(SEAT);
    const cap = program(CAP);
    const well = program(WELL);
    const meter = program(METER);
    const grip = program(GRIP);
    const surfaces = [housing, pane, plate, seat, cap, well, meter, grip];
    /** What each part's lamp and meter are doing now, by shape id. */
    const levels = new Map();
    const spans = new Map();
    let isFading = false;
    let lastDraw = 0;
    const settle = (from, to, seconds, dt, near) => {
        const next = to + (from - to) * Math.exp(-dt / seconds);
        if (Math.abs(next - to) < near)
            return to;
        isFading = true;
        return next;
    };
    /** Small lights the scene does not track, measured where they are now. */
    const smallLamps = ({ shapes, roots }) => {
        if (!shapes.length)
            return [];
        // Several may lie side by side here, each at a place of its own.
        return roots.flatMap(root => [...root.el.querySelectorAll(SMALL_LAMPS)].flatMap(el => {
            if (el.closest('[data-_skeu-scene]') !== root.el)
                return [];
            const origin = root.el.getBoundingClientRect();
            const isDot = el.matches('.astryx-status-dot');
            const isHeading = el.matches('.astryx-heading');
            let { left, top, width, height } = el.getBoundingClientRect();
            if (isHeading) {
                // A heading's box runs the full width; its light comes from the letters.
                const range = document.createRange();
                range.selectNodeContents(el);
                ({ left, top, width, height } = range.getBoundingClientRect());
                top += height * 0.25;
                height *= 0.5;
            }
            if (!width || !height)
                return [];
            if (el.matches(SHINES)) {
                const { color, opacity } = getComputedStyle(el);
                const lamp = lampIn(parseColor(color));
                const power = parseFloat(getComputedStyle(el).getPropertyValue('--skeu-light')) || 1;
                return [{
                        box: { ...shapes[0], x: left - origin.left + root.x, y: top - origin.top + root.y, width, height, radii: [2, 2, 2, 2], opacity: Number(opacity) },
                        lamp: { color: lamp, level: power * evenly(lamp) },
                    }];
            }
            const color = isDot ? TINTS[el.dataset.variant ?? ''] : AMBER;
            if (!color)
                return [];
            return [{
                    box: { ...shapes[0], x: left - origin.left + root.x, y: top - origin.top + root.y, width, height, radii: [2, 2, 2, 2], opacity: 1 },
                    lamp: { color, level: isDot ? 3 : isHeading ? 0.09 : el.matches('.astryx-step-bar') ? 0.6 : 0.9 },
                }];
        }));
    };
    return {
        draw(frame) {
            const { shapes } = frame;
            // `frame.dt` is capped for springs. A fade cannot overshoot, so on a slow
            // machine it follows the clock instead of lasting for many frames.
            const now = performance.now();
            const dt = frame.dt < 0.05 ? frame.dt : Math.min(0.3, (now - lastDraw) / 1000);
            lastDraw = now;
            isFading = false;
            const ids = new Set(shapes.map(shape => shape.id));
            for (const id of levels.keys())
                if (!ids.has(id))
                    levels.delete(id);
            for (const id of spans.keys())
                if (!ids.has(id))
                    spans.delete(id);
            const lamps = new Map();
            const fillOf = new Map();
            for (const shape of shapes) {
                const { color, level: goal } = lampOf(shape);
                const from = levels.get(shape.id) ?? goal;
                const level = settle(from, goal, goal > from ? RISE : FALL, dt, 0.002);
                levels.set(shape.id, level);
                lamps.set(shape, { color, level });
                if (shape.kind !== 'fill')
                    continue;
                const track = shape.parent?.target === 'progress-bar-track'
                    ? shape.parent
                    : shapes.find(({ target, el }) => target === 'slider-track' && el.nextElementSibling?.contains(shape.el));
                if (track)
                    fillOf.set(track, shape);
            }
            // 1. What glows.
            light.begin(frame);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            const emit = (shape, { color, level }) => {
                glow.set({ u_lamp: color, u_level: level });
                drawShape(glow, frame, shape, 4);
            };
            for (const shape of shapes) {
                if (shape.kind === 'knob' || shape.target === 'slider-track' || shape.target === 'progress-bar-track')
                    continue;
                const isTray = (shape.target === 'card' || shape.target === 'code-block') && shape.kind === 'well';
                const lamp = lamps.get(shape);
                // A meter's lamps are small and set deep, so little of them gets out.
                if (isStuck(shape)) {
                    const width = Math.min(shape.width, STUCK * 7);
                    const done = shape.width - width;
                    if (done > 0)
                        emit({ ...shape, width: done }, { ...lamp, level: lamp.level * 0.45 });
                    emit({ ...shape, x: shape.x + done, width }, { color: RED, level: lamp.level * 0.45 });
                }
                else if (!isTray)
                    emit(shape, shape.kind === 'fill' ? { ...lamp, level: lamp.level * 0.45 } : lamp);
            }
            for (const { box, lamp } of smallLamps(frame))
                emit(box, lamp);
            light.end(frame);
            // 2. What it falls on.
            bindScreen();
            for (const surface of surfaces) {
                surface.texture('u_near', light.near, 0);
                surface.texture('u_toward', light.toward, 1);
            }
            gl.disable(gl.BLEND);
            housing.texture('u_tooth', tooth, 2);
            housing.set({ u_ground: frame.ground.slice(0, 3) });
            drawView(housing, frame);
            gl.enable(gl.BLEND);
            const draw = (part, shape, margin, more = {}) => {
                const { color, level } = lamps.get(shape);
                part.set({ u_lamp: color, u_level: level, ...more });
                drawShape(part, frame, shape, margin);
            };
            const isPane = (shape) => shape.target === 'card' || shape.target === 'banner' || shape.target === 'code-block';
            for (const shape of shapes) {
                if (!isPane(shape))
                    continue;
                draw(pane, shape, 34, {
                    u_isTray: shape.kind === 'well',
                    u_isHazard: ['warning', 'error'].includes(shape.el.dataset.status ?? ''),
                });
            }
            for (const shape of shapes) {
                if (shape.target === 'field-status') {
                    const status = statusOf(shape) ?? 'error';
                    draw(plate, shape, 18, { u_isRtl: shape.el.matches(':dir(rtl)'), u_face: FACES[status] });
                }
            }
            for (const shape of shapes) {
                if (shape.kind !== 'well' || isPane(shape))
                    continue;
                if (shape.target === 'slider-track' || shape.target === 'progress-bar-track') {
                    const fill = fillOf.get(shape);
                    const isTall = shape.height > shape.width;
                    const start = !fill ? 0 : isTall ? shape.y + shape.height / 2 - fill.y - fill.height : fill.x - shape.x - shape.width / 2;
                    const end = !fill ? 0 : start + (isTall ? fill.height : fill.width);
                    // Phosphor behind the moving end takes a moment to go dark.
                    const [a, b] = spans.get(shape.id) ?? [start, end];
                    const trail = [settle(a, start, FALL * 1.6, dt, 0.3), settle(b, end, FALL * 1.6, dt, 0.3)];
                    spans.set(shape.id, trail);
                    const { color, level } = fill ? lamps.get(fill) : lamps.get(shape);
                    meter.set({
                        u_lamp: color, u_level: level,
                        u_span: [start, end, Math.min(start, trail[0]), Math.max(end, trail[1])],
                        u_scale: shape.target === 'slider-track',
                        u_stuck: RED, u_last: fill && isStuck(fill) ? STUCK : 0,
                    });
                    drawShape(meter, frame, shape, 14);
                }
                else {
                    draw(well, shape, 3, {
                        u_isHex: shape.target === 'radio-indicator',
                        u_isLamp: ['radio-indicator', 'checkbox-indicator', 'switch'].includes(shape.target),
                    });
                }
            }
            // A cap moves when pressed; the hole it sits in does not.
            for (const shape of shapes) {
                if (shape.kind !== 'key' || shape.target === 'segmented-control-item')
                    continue;
                const { offsetWidth: width, offsetHeight: height } = shape.el;
                const rest = { ...shape, x: shape.x + (shape.width - width) / 2, y: shape.y + (shape.height - height) / 2, width, height };
                if (shape.press)
                    rest.y -= new DOMMatrixReadOnly(getComputedStyle(shape.el).transform).f;
                lamps.set(rest, lamps.get(shape));
                draw(seat, rest, 8, { u_isHazard: shape.el.dataset.variant === 'destructive' });
            }
            for (const shape of shapes) {
                if (shape.kind === 'key') {
                    const isLoose = shape.target === 'segmented-control-item';
                    // Under a finger Astryx enlarges the selection, as if it were picked up.
                    const lift = isLoose ? Math.min(1, Math.max(0, (shape.height - shape.el.offsetHeight) / 6)) : 0;
                    draw(cap, shape, isLoose ? 26 : 1, { u_isLoose: isLoose, u_lift: lift });
                }
                else if (shape.kind === 'knob')
                    draw(grip, shape, 14);
            }
            return isFading;
        },
    };
};

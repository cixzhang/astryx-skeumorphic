import { CAP, CHASSIS, DISC, FADER, PLATE, POCKET, SEAT, SLOT, WINDOW } from './shaders.js';
/** Scratches from an abrasive belt: long, fine and barely apart in tone. */
function paintGrain(context, size) {
    let seed = 11;
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const image = context.createImageData(size, size);
    for (let y = 0; y < size; y++) {
        // Two runs of scratches, one long and one short, each joined end to start.
        const [long, short] = [6, 22].map(count => Float32Array.from({ length: count }, random));
        const read = (run, x) => {
            const at = (x / size) * run.length;
            const [i, t] = [Math.floor(at), at % 1];
            const k = t * t * (3 - 2 * t);
            return run[i] * (1 - k) + run[(i + 1) % run.length] * k;
        };
        for (let x = 0; x < size; x++) {
            const value = 0.6 * read(long, x) + 0.4 * read(short, x);
            image.data.set([value * 255, 0, 0, 255], (y * size + x) * 4);
        }
    }
    context.putImageData(image, 0, 0);
}
/** How far each cap travels, in CSS pixels. The theme moves it; see `--skeu-travel`. */
const TRAVEL = { button: 2, 'toggle-button': 2 };
const hashOf = (id) => {
    const x = Math.sin(id * 127.1) * 43758.5453;
    return x - Math.floor(x);
};
/** The brushed front panel of an amplifier, in soft studio light. */
export const frontPanel = kit => {
    const { gl, program, paintTexture, bindScreen, drawView, drawShape } = kit;
    const grain = paintTexture(512, paintGrain);
    const chassis = program(CHASSIS);
    const plate = program(PLATE);
    const pocket = program(POCKET);
    const window_ = program(WINDOW);
    const slot = program(SLOT);
    const seat = program(SEAT);
    const cap = program(CAP);
    const fader = program(FADER);
    const disc = program(DISC);
    const programs = [chassis, plate, pocket, window_, slot, seat, cap, fader, disc];
    /** The camera leans a little towards the pointer, so the metal comes alive. */
    let lean = 0;
    const draw = (frame) => {
        const { shapes, sceneWidth, pointer } = frame;
        const goal = pointer && !frame.reducesMotion ? (pointer.x / sceneWidth - 0.5) * 0.16 : 0;
        lean += (goal - lean) * (1 - Math.exp(-frame.dt / 0.25));
        const isLeaning = Math.abs(goal - lean) > 0.0005;
        if (!isLeaning)
            lean = goal;
        const reach = Math.min(1500, Math.max(640, sceneWidth));
        // The lights stand still while the page scrolls past them.
        const root = gl.canvas.parentElement;
        const top = root.scrollTop - root.getBoundingClientRect().top;
        const eye = [sceneWidth * 0.5 + lean * reach, top + innerHeight * 0.45];
        const rgb = (name) => frame.token(name).slice(0, 3);
        const accent = rgb('--color-accent');
        const bulb = rgb('--skeu-bulb');
        const pipe = rgb('--skeu-pipe');
        bindScreen();
        for (const each of programs) {
            each.set({ u_eye: eye, u_reach: reach });
            each.texture('u_grain', grain, 0);
        }
        gl.disable(gl.BLEND);
        chassis.set({ u_ground: frame.ground.slice(0, 3) });
        drawView(chassis, frame);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        const fills = new Map();
        for (const shape of shapes) {
            if (shape.kind !== 'fill')
                continue;
            const track = shape.parent?.target === 'progress-bar-track'
                ? shape.parent
                : shapes.find(({ target, el }) => target === 'slider-track' && el.nextElementSibling?.contains(shape.el));
            if (track)
                fills.set(track, shape);
        }
        const drawWell = (shape) => {
            switch (shape.target) {
                case 'card':
                case 'segmented-control':
                    return drawShape(pocket, frame, shape, 3);
                case 'slider-track':
                case 'progress-bar-track': {
                    const fill = fills.get(shape);
                    const isTall = shape.height > shape.width;
                    // Measured along the travel from the middle, up being on for a tall one.
                    const start = !fill ? 0 : isTall ? shape.y + shape.height / 2 - fill.y - fill.height : fill.x - shape.x - shape.width / 2;
                    const span = [start, start + (!fill ? 0 : isTall ? fill.height : fill.width)];
                    const isLadder = shape.target === 'progress-bar-track';
                    const variant = fill?.el.dataset.variant ?? 'accent';
                    const isPlain = !isLadder || variant === 'accent' || variant === 'neutral';
                    const lit = !isLadder ? pipe : isPlain ? bulb : fill.color.slice(0, 3);
                    slot.set({ u_kind: isLadder ? 1 : 0, u_span: span, u_lit: lit, u_peak: isPlain ? accent : lit });
                    return drawShape(slot, frame, shape, 3);
                }
                case 'switch':
                    slot.set({ u_kind: 2, u_span: [0, 0], u_lit: accent });
                    return drawShape(slot, frame, shape, 3);
                default: {
                    const isLamp = shape.target === 'checkbox-indicator' || shape.target === 'radio-indicator';
                    window_.set({ u_lamp: 0.35 * shape.hover + shape.focus, u_glow: isLamp ? shape.on : 0 });
                    return drawShape(window_, frame, shape, 3);
                }
            }
        };
        const joined = ({ radii: [a, b, c, d] }) => [Number(a + d < 0.5), Number(b + c < 0.5)];
        const shiftOf = (el) => {
            const { transform } = getComputedStyle(el);
            return transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).f;
        };
        const drawPart = (part, shape, margin) => {
            part.set({ u_lit: accent });
            drawShape(part, frame, shape, margin);
        };
        // A cut-out never covers a cap beside it, so all of them go in first.
        const isSeated = (shape) => shape.kind === 'key' && shape.target !== 'segmented-control-item';
        let i = 0;
        const flushSeats = (from) => {
            for (let j = from; j < shapes.length && isSeated(shapes[j]); j++) {
                const shape = shapes[j];
                const travel = TRAVEL[shape.target] ?? 1;
                seat.set({ u_travel: travel, u_joined: joined(shape) });
                drawShape(seat, frame, { ...shape, y: shape.y - (TRAVEL[shape.target] ? shiftOf(shape.el) : 0) }, 6);
            }
        };
        for (const shape of shapes) {
            if (isSeated(shape) && (i === 0 || !isSeated(shapes[i - 1])))
                flushSeats(i);
            i++;
            if (shape.kind === 'sheet') {
                if (shape.target === 'banner') {
                    window_.set({ u_lamp: 0, u_glow: 0 });
                    drawShape(window_, frame, shape, 3);
                    continue;
                }
                const isPressable = shape.el.matches('.astryx-selectable-card,.astryx-clickable-card');
                plate.set({
                    u_tilt: [(hashOf(shape.id) - 0.5) * 0.16 + (isPressable ? 0.05 * shape.hover : 0), 0],
                    u_sunk: isPressable ? Math.max(shape.press, shape.on) : 0,
                });
                drawShape(plate, frame, shape, 22);
            }
            else if (shape.kind === 'well')
                drawWell(shape);
            else if (shape.kind === 'key') {
                const isLoose = shape.target === 'segmented-control-item';
                const travel = TRAVEL[shape.target] ?? 1;
                const up = shape.isDisabled ? 0 : isLoose ? 1 : TRAVEL[shape.target] ? travel - shiftOf(shape.el) : travel;
                cap.set({
                    u_up: up, u_isLoose: isLoose, u_joined: isLoose ? [0, 0] : joined(shape),
                    u_hasLamp: shape.target === 'toggle-button',
                });
                drawPart(cap, shape, 12);
            }
            else if (shape.kind === 'knob')
                drawPart(shape.target === 'slider-thumb' ? fader : disc, shape, 18);
        }
        return isLeaning;
    };
    return { draw };
};

/** How far a bun can be pushed down, in CSS pixels. */
export const SQUASH = 4;
/** The oven door is iron: it goes in a little, and stops dead. */
const DOOR = 2;
const LATCHED = 2;
/** A tap shorter than this still squashes it. */
const LEAST_HOLD = 0.12;
/** Astryx turns a loading button off, but it is not one to leave flat. */
const isOff = ({ isDisabled, el }) => isDisabled && !el.querySelector('.skeu-dough');
export const isOven = ({ el, target }) => target === 'button' && el.dataset.variant === 'destructive';
export const isBoardKey = ({ el }) => el.matches('.astryx-selectable-card,.astryx-clickable-card');
const depthOf = (shape) => {
    if (isOven(shape))
        return DOOR;
    if (shape.target === 'button' || shape.target === 'toggle-button')
        return SQUASH;
    return isBoardKey(shape) ? 3 : 0;
};
/** Wrinkles gather as a finger stays, and smooth out a little after the shape has. */
const [GATHER, SMOOTH] = [0.2, 0.32];
const isThumb = ({ target }) => target === 'slider-thumb';
/**
 * Bread gives at once under a finger, and takes its time coming back. The
 * springs of the other parts answer faster, so these are its own. They set `translate`
 * on the real elements, which moves the words with the drawing.
 */
export function createRise() {
    const buns = new Map();
    let isMoving = false;
    const release = (el) => {
        el.style.removeProperty('translate');
        buns.delete(el);
    };
    /** Moves everything on by one frame, and the shapes measured before it too. */
    const update = (frame) => {
        isMoving = false;
        const present = new Set();
        const shifts = new Map();
        for (const shape of frame.shapes) {
            let shift = (shape.parent && shifts.get(shape.parent)) ?? 0;
            const depth = depthOf(shape);
            if (depth || isThumb(shape)) {
                const { el, x, y, width, height, isDisabled } = shape;
                const isBread = depth === SQUASH || isThumb(shape);
                let bun = buns.get(el);
                const isNew = !bun;
                if (!bun)
                    buns.set(el, (bun = { at: 0, speed: 0, shown: 0, crease: 0, dent: [0, 0] }));
                present.add(el);
                const tap = isDisabled ? undefined : frame.taps.findLast(({ x: tx, y: ty, age }) => age < LEAST_HOLD && tx > x && tx < x + width && ty > y && ty < y + height + SQUASH);
                if (tap)
                    bun.dent = [tap.x - x - width / 2, tap.y - y - height / 2];
                const isDown = !!tap || (!isDisabled && el.matches(':active,[data-astryx-press="on"]'));
                const isLatched = el.getAttribute('aria-pressed') === 'true';
                const goal = isDown ? depth : isLatched && isBread ? LATCHED : isOff(shape) && isBread ? 1.5 : 0;
                if (isNew || frame.reducesMotion)
                    Object.assign(bun, { at: goal, speed: 0 });
                else {
                    const [rate, damping] = isDown ? [44, 0.9] : isBread ? [15, 0.42] : [26, 0.8];
                    // Whole steps of 4 ms keep it steady on a slow machine.
                    for (let left = frame.dt; left > 1e-5; left -= 0.004) {
                        const h = Math.min(left, 0.004);
                        bun.speed += (rate * rate * (goal - bun.at) - 2 * damping * rate * bun.speed) * h;
                        bun.at += bun.speed * h;
                    }
                    if (Math.abs(bun.at - goal) < 0.02 && Math.abs(bun.speed) < 0.2)
                        Object.assign(bun, { at: goal, speed: 0 });
                }
                // Without motion, a flatter and duller bun says it alone.
                const wrinkled = !isBread || frame.reducesMotion ? 0 : isDown ? 1 : isLatched ? 0.1 : 0;
                bun.crease += (wrinkled - bun.crease) * (isNew || frame.reducesMotion ? 1 : 1 - Math.exp(-frame.dt / (isDown ? GATHER : SMOOTH)));
                if (Math.abs(bun.crease - wrinkled) < 0.01)
                    bun.crease = wrinkled;
                else
                    isMoving = true;
                if (bun.at !== goal || bun.speed || tap)
                    isMoving = true;
                const next = Math.round(bun.at * 16) / 16;
                if (next !== bun.shown) {
                    if (next)
                        el.style.translate = `0 ${next}px`;
                    else
                        el.style.removeProperty('translate');
                    shift += next - bun.shown;
                    bun.shown = next;
                }
            }
            shifts.set(shape, shift);
            shape.y += shift;
        }
        for (const el of buns.keys())
            if (!present.has(el))
                release(el);
    };
    return {
        update,
        /** How far down it is now. Below zero as it springs up past its rest. */
        depth: ({ el }) => buns.get(el)?.at ?? 0,
        crease: ({ el }) => buns.get(el)?.crease ?? 0,
        dent: ({ el }) => buns.get(el)?.dent ?? [0, 0],
        isMoving: () => isMoving,
        dispose: () => [...buns.keys()].forEach(release),
    };
}

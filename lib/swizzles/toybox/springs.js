/** How far a key goes down, in CSS pixels, and where a latched one rests. */
export const TRAVEL = 5;
const LATCHED = 3;
/** A tap shorter than this still goes all the way down. */
const LEAST_HOLD = 0.1;
/** Moves a spring on. Whole steps of 4 ms keep it steady on a slow machine. */
function step(spring, goal, dt, rate, damping) {
    for (let left = dt; left > 1e-5; left -= 0.004) {
        const h = Math.min(left, 0.004);
        spring.speed += (rate * rate * (goal - spring.at) - 2 * damping * rate * spring.speed) * h;
        spring.at += spring.speed * h;
    }
    if (Math.abs(spring.at - goal) < 0.004 && Math.abs(spring.speed) < 0.05)
        Object.assign(spring, { at: goal, speed: 0 });
}
const travels = ({ el, target }) => target === 'button' || target === 'toggle-button' ? TRAVEL : el.matches('.astryx-selectable-card,.astryx-clickable-card') ? 4 : 0;
const isHeld = ({ el, isDisabled }) => !isDisabled && el.matches(':active,[data-astryx-press="on"]');
/**
 * Pushes the real elements down, so their words move with the drawing. It sets
 * `translate`, which no part it touches uses for itself.
 */
export function createSprings() {
    const movers = new Map();
    const pops = new WeakMap();
    let isMoving = false;
    const release = (el) => {
        el.style.removeProperty('translate');
        movers.delete(el);
    };
    /** Moves every key on by one frame, and the shapes measured before it too. */
    const update = (frame) => {
        isMoving = false;
        const present = new Set();
        const shifts = new Map();
        for (const shape of frame.shapes) {
            let shift = (shape.parent && shifts.get(shape.parent)) ?? 0;
            const travel = travels(shape);
            if (travel) {
                const { el, on, x, y, width, height } = shape;
                const isCard = shape.kind === 'sheet';
                const wasTapped = !shape.isDisabled && frame.taps.some(tap => tap.age < LEAST_HOLD && tap.x > x && tap.x < x + width && tap.y > y && tap.y < y + height + TRAVEL);
                const isDown = isHeld(shape) || wasTapped;
                const isLatched = on > 0.5 || el.getAttribute('aria-pressed') === 'true';
                // A disabled key has no travel left in it.
                const goal = isDown ? travel : isLatched || shape.isDisabled ? LATCHED : 0;
                let mover = movers.get(el);
                if (!mover)
                    movers.set(el, (mover = { at: goal, speed: 0, shown: 0 }));
                present.add(el);
                if (frame.reducesMotion)
                    Object.assign(mover, { at: goal, speed: 0 });
                // Down fast onto a soft stop; up more slowly, and a little too far.
                else if (goal > mover.at + 0.01 && isDown)
                    step(mover, goal, frame.dt, 46, 0.86);
                else
                    step(mover, goal, frame.dt, isCard ? 24 : 27, isCard ? 0.6 : 0.4);
                if (mover.at !== goal || mover.speed)
                    isMoving = true;
                if (wasTapped)
                    isMoving = true;
                const next = Math.round(mover.at * 16) / 16;
                if (next !== mover.shown) {
                    if (next)
                        el.style.translate = `0 ${next}px`;
                    else
                        el.style.removeProperty('translate');
                    shift += next - mover.shown;
                    mover.shown = next;
                }
            }
            shifts.set(shape, shift);
            shape.y += shift;
        }
        for (const el of movers.keys())
            if (!present.has(el))
                release(el);
    };
    /** How far a key is down now, overshoot included. */
    const depth = ({ el }) => movers.get(el)?.at ?? 0;
    /** A 0 to 1 value that snaps to its goal with a little bounce. */
    const pop = (shape, goal, frame, damping = 0.5) => {
        let spring = pops.get(shape.el);
        if (!spring || frame.reducesMotion)
            pops.set(shape.el, (spring = { at: goal, speed: 0 }));
        step(spring, goal, frame.dt, goal > 0.5 ? 30 : 40, goal > 0.5 ? damping : 0.9);
        if (spring.at !== goal || spring.speed)
            isMoving = true;
        return spring.at;
    };
    return { update, depth, pop, isMoving: () => isMoving, dispose: () => [...movers.keys()].forEach(release) };
}

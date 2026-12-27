const ramp = (from, to, at) => {
    const t = Math.min(1, Math.max(0, (at - from) / (to - from)));
    return t * t * (3 - 2 * t);
};
/** One round: it rises, then browns, rests, and makes way for the next. */
export function proofAt(at) {
    const left = 1 - ramp(0.92, 1, at);
    return { risen: ramp(0.03, 0.42, at) * left, baked: ramp(0.42, 0.78, at) * left };
}
/** Risen and not yet in the oven, for a reader who wants no motion. */
const STILL = 0.42;
/** Seconds to turn from a finished bun to dough, and back. */
const TURN = 0.14;
/** What the theme's own spinner is. Astryx puts one in a button that is loading. */
const spinnerIn = ({ el }) => el.querySelector('.skeu-dough');
/** A button that is loading is dough. It keeps time with the spinner it hides. */
export function createProofs() {
    const proofs = new Map();
    let isMoving = false;
    return {
        update({ shapes, dt, reducesMotion }) {
            isMoving = false;
            const present = new Set();
            for (const shape of shapes) {
                if (shape.target !== 'button')
                    continue;
                const spinner = spinnerIn(shape);
                const now = proofs.get(shape.el);
                if (!spinner && !now)
                    continue;
                const animation = spinner?.getAnimations()[0];
                const lasts = Number(animation?.effect?.getTiming().duration) || 1;
                const goal = !spinner ? { risen: 1, baked: 1 }
                    : proofAt(animation && !reducesMotion ? (Number(animation.currentTime) / lasts) % 1 : STILL);
                const k = reducesMotion ? 1 : 1 - Math.exp(-dt / TURN);
                const from = now ?? { risen: 1, baked: 1 };
                const next = { risen: from.risen + (goal.risen - from.risen) * k, baked: from.baked + (goal.baked - from.baked) * k };
                if (!spinner && next.risen > 0.99 && next.baked > 0.99)
                    continue;
                present.add(shape.el);
                proofs.set(shape.el, next);
                if (!reducesMotion)
                    isMoving = true;
            }
            for (const el of proofs.keys())
                if (!present.has(el))
                    proofs.delete(el);
        },
        of: ({ el }) => proofs.get(el),
        isMoving: () => isMoving,
    };
}

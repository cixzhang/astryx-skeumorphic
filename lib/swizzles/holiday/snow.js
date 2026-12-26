/** How long snow takes to gather again, in seconds. */
const GATHERS = 3.2;
/**
 * A little snow on the first main button of a page, and on no other. A press
 * shakes it loose; it falls, and gathers again.
 */
export function createSnow() {
    const amounts = new WeakMap();
    let falling = [];
    let hero = null;
    const mayHold = ({ kind, target, isDisabled, el }) => kind === 'key' && target === 'button' && !isDisabled && el.dataset.variant === 'primary' &&
        !el.matches('.astryx-chat-send-button');
    return {
        on: (shape) => (shape.el === hero ? (amounts.get(shape.el)?.amount ?? 1) : 0),
        crumbs: () => falling.map(({ x, y, radius, age, life }) => ({ x, y, radius, fade: Math.min(1, (life - age) * 5) })),
        /** Returns true while any snow moves. */
        update(frame) {
            let isMoving = false;
            hero = frame.shapes.find(mayHold)?.el ?? null;
            for (const shape of frame.shapes) {
                if (shape.el !== hero)
                    continue;
                let state = amounts.get(shape.el);
                if (!state)
                    amounts.set(shape.el, (state = { amount: 1, bare: 0 }));
                if (frame.reducesMotion) {
                    state.amount = 1;
                    continue;
                }
                if (shape.press > 0.4) {
                    if (state.amount > 0.25) {
                        const count = Math.round(5 + 9 * state.amount);
                        for (let i = 0; i < count; i++) {
                            const at = 0.08 + 0.84 * Math.random();
                            falling.push({
                                x: shape.x + shape.width * at, y: shape.y - 1 + Math.random() * 2,
                                vx: (at - 0.5) * 34 + (Math.random() - 0.5) * 26, vy: -14 - Math.random() * 34,
                                radius: 0.6 + 1.1 * Math.random() ** 2, age: 0, life: 0.5 + 0.35 * Math.random(),
                            });
                        }
                    }
                    state.amount *= Math.exp(-frame.dt / 0.03);
                    state.bare = 0;
                }
                else if (state.amount < 1) {
                    state.bare += frame.dt;
                    if (state.bare > 0.7)
                        state.amount = Math.min(1, state.amount + frame.dt / GATHERS);
                }
                if (state.amount < 1)
                    isMoving = true;
            }
            for (const crumb of falling) {
                crumb.age += frame.dt;
                crumb.vy += 260 * frame.dt;
                crumb.vx *= Math.exp(-frame.dt * 2);
                crumb.x += crumb.vx * frame.dt;
                crumb.y += crumb.vy * frame.dt;
            }
            falling = falling.filter(({ age, life }) => age < life);
            return isMoving || falling.length > 0;
        },
    };
}

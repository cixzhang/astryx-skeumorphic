import type {Frame, Shape} from 'astryx-skeuomorphic/scene';

/** How far a part is pressed out, and the dent a finger left in it. */
export interface Pressed {
  flat: number;
  /** From the part's centre, in CSS pixels. */
  x: number;
  y: number;
  dent: number;
}
const AT_REST: Pressed = {flat: 0, x: 0, y: 0, dent: 0};

/** Seconds. Paint gives at once, and is slow to gather itself again. */
const GIVE = 0.035;
const SETTLE = 0.32;
const CLOSE_UP = 0.5;
/** A tap can be over before the browser has painted. It still leaves a mark. */
const SHORTEST = 0.13;

export function createPresses() {
  const all = new Map<number, Pressed>();

  /** Moves every press on. Returns true while any is still on its way. */
  const update = ({shapes, taps, dt, reducesMotion}: Frame) => {
    let isMoving = false;
    const seen = new Set<number>();
    for (const shape of shapes) {
      if (shape.kind !== 'key' && shape.kind !== 'knob') continue;
      seen.add(shape.id);
      const [cx, cy] = [shape.x + shape.width / 2, shape.y + shape.height / 2];
      const tap = shape.isDisabled ? undefined : taps.findLast(({x, y}) =>
        Math.abs(x - cx) < shape.width / 2 + 3 && Math.abs(y - cy) < shape.height / 2 + 3);
      const isFresh = tap !== undefined && tap.age < SHORTEST;
      const isHeld = isFresh || (shape.press > 0 && shape.el.matches(':active'));
      const now = all.get(shape.id);
      if (!now) {
        // First sight: a latched toggle is flat already.
        all.set(shape.id, {...AT_REST, flat: shape.press});
        continue;
      }
      if (isFresh) Object.assign(now, {x: tap.x - cx, y: tap.y - cy});
      const goal = isHeld ? 1 : shape.el.getAttribute('aria-pressed') === 'true' ? 0.8 : 0;
      const dent = isHeld ? 1 : 0;
      const step = (from: number, to: number, seconds: number) => {
        const next = reducesMotion ? to : from + (to - from) * (1 - Math.exp(-dt / seconds));
        return Math.abs(next - to) < 0.004 ? to : next;
      };
      now.flat = step(now.flat, goal, goal > now.flat ? GIVE : SETTLE);
      now.dent = step(now.dent, dent, dent > now.dent ? GIVE : CLOSE_UP);
      if (now.flat !== goal || now.dent !== dent || isFresh) isMoving = true;
    }
    for (const id of all.keys()) if (!seen.has(id)) all.delete(id);
    return isMoving;
  };

  const of = (shape: Shape) => all.get(shape.id) ?? AT_REST;
  return {update, of};
}

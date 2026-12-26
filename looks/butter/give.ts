import type {Frame, Shape} from 'astryx-skeuomorphic/scene';

/** How far a pat, and a slab, can be pushed down, in CSS pixels. */
export const GIVE = 2;
const LATCHED = 1.25;
/** A tap shorter than this still leaves its dent. */
const LEAST_HOLD = 0.12;
/** Seconds to go in, to come back up, and for the thumbprint to close after it. */
const IN = 0.022;
const UP = 0.11;
const HEAL = 0.26;
/** Under a held thumb the butter melts outward, and the paper creases. */
const MELT = 0.55;
const SET = 0.34;
const CRUMPLE = 0.05;
const SMOOTH = 0.6;

interface Press {
  /** Pixels down. */
  at: number;
  /** How deep the thumbprint is, from 0 to 1. */
  dent: number;
  /** How far the butter has melted round it, from 0 to 1. A tap melts a little. */
  melt: number;
  /** How far the paper is gathered, from 0 to 1. The last thing to go. */
  crease: number;
  /** Where the thumb went in, from the middle. */
  x: number;
  y: number;
  /** Pixels its element is moved by now. */
  shown: number;
}

const gives = ({el, target}: Shape) =>
  target === 'button' || target === 'toggle-button' || target === 'calendar-day' ||
  el.matches('.astryx-selectable-card,.astryx-clickable-card');

/**
 * Butter goes in under a thumb at once, and never springs: it eases back, and
 * the print closes last. This sets `translate` on the real elements, which
 * moves the words with the drawing.
 */
export function createGive() {
  const presses = new Map<HTMLElement, Press>();
  let isMoving = false;

  const release = (el: HTMLElement) => {
    el.style.removeProperty('translate');
    presses.delete(el);
  };
  const toward = (from: number, to: number, dt: number, seconds: number) => {
    const next = from + (to - from) * (1 - Math.exp(-dt / seconds));
    return Math.abs(next - to) < 0.012 ? to : next;
  };

  /** Moves everything on by one frame, and the shapes measured before it too. */
  const update = (frame: Frame) => {
    isMoving = false;
    const present = new Set<HTMLElement>();
    const shifts = new Map<Shape, number>();
    for (const shape of frame.shapes) {
      let shift = (shape.parent && shifts.get(shape.parent)) ?? 0;
      if (gives(shape)) {
        const {el, x, y, width, height, isDisabled} = shape;
        const isLatched = el.getAttribute('aria-pressed') === 'true';
        const rest = isLatched ? LATCHED : 0;
        const known = presses.get(el);
        const press = known ?? {at: rest, dent: 0, melt: 0, crease: 0, x: 0, y: 0, shown: 0};
        presses.set(el, press);
        present.add(el);
        const tap = isDisabled ? undefined : frame.taps.findLast(({x: tx, y: ty}) =>
          tx > x && tx < x + width && ty > y && ty < y + height + GIVE);
        const isDown = !isDisabled && (el.matches(':active,[data-astryx-press="on"]') || (!!tap && tap.age < LEAST_HOLD));
        // A key press has no place, so it goes in the middle.
        if (isDown && press.dent < 0.05) Object.assign(press, {x: 0, y: 0});
        if (tap && tap.age < LEAST_HOLD) Object.assign(press, {x: tap.x - x - width / 2, y: tap.y - y - height / 2});
        const [at, dent] = [isDown ? GIVE : rest, isDown ? 1 : 0];
        if (frame.reducesMotion) Object.assign(press, {at, dent, melt: 0, crease: 0});
        else {
          press.at = toward(press.at, at, frame.dt, isDown ? IN : UP);
          press.dent = toward(press.dent, dent, frame.dt, isDown ? IN : HEAL);
          if (isDown) press.melt = Math.max(press.melt, 0.3 * press.dent);
          press.melt = toward(press.melt, dent, frame.dt, isDown ? MELT : SET);
          press.crease = toward(press.crease, dent, frame.dt, isDown ? CRUMPLE : SMOOTH);
          if (press.melt !== dent || press.crease !== dent) isMoving = true;
        }
        if (press.at !== at || press.dent !== dent || (tap && tap.age < LEAST_HOLD)) isMoving = true;
        const next = Math.round(press.at * 16) / 16;
        if (next !== press.shown) {
          if (next) el.style.translate = `0 ${next}px`;
          else el.style.removeProperty('translate');
          shift += next - press.shown;
          press.shown = next;
        }
      }
      shifts.set(shape, shift);
      shape.y += shift;
    }
    for (const el of presses.keys()) if (!present.has(el)) release(el);
  };

  return {
    update,
    of: ({el}: Shape) => presses.get(el) ?? {at: 0, dent: 0, melt: 0, crease: 0, x: 0, y: 0},
    isMoving: () => isMoving,
    dispose: () => [...presses.keys()].forEach(release),
  };
}

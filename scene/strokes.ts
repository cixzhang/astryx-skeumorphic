import type {Stroke} from './types.js';

/** What a finger or a mouse drew over an element, from its top left corner. */
export interface Mark extends Stroke { el: HTMLElement }

type At = {clientX: number; clientY: number; target: EventTarget | null};

/**
 * Follows every finger, and the mouse, over the elements that `find` names, and
 * tells of each line they draw. One that starts on an element stays with it.
 */
export function followStrokes(on: HTMLElement | Document, find: (target: Element) => HTMLElement | null, tell: (mark: Mark) => void, signal: AbortSignal) {
  const last = new Map<number | 'mouse', {el: HTMLElement; x: number; y: number}>();
  const listen = (target: EventTarget, names: string[], run: (event: Event) => void) =>
    names.forEach(name => target.addEventListener(name, run, {signal, passive: true, capture: true}));
  const move = (who: number | 'mouse', {clientX, clientY, target}: At, isHeld: boolean) => {
    const from = last.get(who);
    const el = target instanceof Element && target.isConnected ? find(target) : null;
    if (!el) {
      last.delete(who);
      return;
    }
    const box = el.getBoundingClientRect();
    const [x, y] = [clientX - box.left, clientY - box.top];
    last.set(who, {el, x, y});
    if (from?.el === el) tell({el, x0: from.x, y0: from.y, x1: x, y1: y, isHeld});
  };
  // Touch events go on while a finger scrolls. Pointer events stop there.
  listen(on, ['touchstart', 'touchmove'], event => {
    for (const touch of (event as TouchEvent).changedTouches) move(touch.identifier, touch, true);
  });
  listen(window, ['touchend', 'touchcancel'], event => {
    for (const touch of (event as TouchEvent).changedTouches) last.delete(touch.identifier);
  });
  listen(on, ['pointermove'], event => {
    const {pointerType, buttons} = event as PointerEvent;
    if (pointerType === 'mouse') move('mouse', event as PointerEvent, buttons > 0);
  });
  listen(document.documentElement, ['pointerleave'], event => event.target === document.documentElement && last.delete('mouse'));
}

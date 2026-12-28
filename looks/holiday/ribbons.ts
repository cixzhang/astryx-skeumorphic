import type {Frame, Shape} from 'astryx-skeuomorphic/scene';
import {BOW} from './bow.js';

export interface Tied {
  /** Middle and width of the band, in scene pixels. */
  x: number;
  width: number;
  seed: number;
  /** Where the bow's knot is, and how long a loop is. Null where words are in its way. */
  bow: {x: number; y: number; unit: number} | null;
}

/** The same for the same words, so a gift looks the same on every visit. */
function hashOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < Math.min(text.length, 40); i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0) % 9973;
}

/**
 * Is there anything to read or press in this box, in window pixels? `itself` does not count, nor do
 * fills: they run on, unseen, past the groove that clips them.
 */
export function isTaken(root: Element, left: number, top: number, right: number, bottom: number, itself?: Element): boolean {
  const meets = (box: DOMRect) => box.width > 1 && box.left < right && box.right > left && box.top < bottom && box.bottom > top;
  // What opens above this has a place of its own, even where it is written inside.
  const isAbove = (el: Element) => {
    const layer = el.closest('dialog,[popover]');
    return layer !== null && layer !== root && root.contains(layer);
  };
  const range = document.createRange();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const {nodeValue, parentElement} = walker.currentNode;
    if (!nodeValue!.trim() || !meets(parentElement!.getBoundingClientRect()) || parentElement!.closest('style') || isAbove(parentElement!)) continue;
    range.selectNodeContents(walker.currentNode);
    if (meets(range.getBoundingClientRect())) return true;
  }
  return [...root.querySelectorAll('button,input,textarea,[role="button"],[data-_skeu-lit]:not([data-_skeu-lit="sheet"],[data-_skeu-lit="fill"])')]
    .some(el => el !== itself && !(itself && el.parentElement === itself && el.tagName === 'INPUT') && !isAbove(el) && meets(el.getBoundingClientRect()));
}

/**
 * Which parcels are tied, and how. The theme decides: it leaves a clear lane,
 * `--skeu-ribbon-lane`, down the end side of a card, and a ribbon lies in it.
 * A dialog keeps its lane with a margin on what is inside, and says so with
 * `--skeu-dialog-lane`. `--skeu-dialog-side` is how much of its foot is the side of the box.
 */
export function createRibbons() {
  const seeds = new WeakMap<Element, number>();
  let found = new Map<Element, Tied>();
  let sides = new Map<Element, number>();
  let foundFor = '';
  let version = 0;

  const seed = (el: Element) => {
    let value = seeds.get(el);
    if (value === undefined) seeds.set(el, (value = hashOf(el.textContent ?? '')));
    return value;
  };

  return {
    seed,
    version: () => version,
    pictureOf: (x: number, y: number, unit: number) =>
      [x + BOW.left * unit, y + BOW.top * unit, (BOW.right - BOW.left) * unit, (BOW.bottom - BOW.top) * unit] as const,
    /** How much of this shape's own height is the side of its box. */
    sideOf: (shape: Shape): number => sides.get(shape.el) ?? 0,
    find: (shape: Shape): Tied | null => found.get(shape.el) ?? null,

    update(frame: Frame) {
      const sheets = frame.shapes.filter(({kind}) => kind === 'sheet');
      const layout = [frame.sceneWidth, frame.sceneHeight, ...sheets.map(({id, x, y, width, height}) => [id, x, y, width, height].join())].join(';');
      if (layout !== foundFor) {
        foundFor = layout;
        version++;
        const next = new Map<Element, Tied>();
        sides = new Map();
        for (const shape of sheets) {
          const style = getComputedStyle(shape.el);
          const isDialog = shape.target === 'dialog';
          // Only a card has one: a message or a banner in it inherits the property.
          let lane = 0;
          if (isDialog) {
            sides.set(shape.el, parseFloat(style.getPropertyValue('--skeu-dialog-side')) || 0);
            const inside = shape.el.firstElementChild;
            if (inside && parseFloat(style.getPropertyValue('--skeu-dialog-lane'))) lane = parseFloat(getComputedStyle(inside).marginInlineEnd);
          } else if (shape.target === 'card' && parseFloat(style.getPropertyValue('--skeu-ribbon-lane'))) lane = parseFloat(style.paddingInlineEnd);
          if (!lane) continue;
          const isLeft = style.direction === 'rtl';
          const x = isLeft ? shape.x + lane / 2 : shape.x + shape.width - lane / 2;
          const width = Math.max(14, lane * 0.4);
          let bow: Tied['bow'] = null;
          const root = shape.el.closest('[data-_skeu-scene]')!;
          const box = shape.el.getBoundingClientRect();
          // From the scene to the window. A dialog grows as it opens, and is measured as if it did not.
          const zoom = box.width / shape.width || 1;
          const toLeft = (at: number) => box.left + (at - shape.x) * zoom;
          const toTop = (at: number) => box.top + (at - shape.y) * zoom;
          // Something too wide for its card has run into the lane: leave it be.
          if (isTaken(shape.el, toLeft(x - width / 2), box.top, toLeft(x + width / 2), box.bottom, shape.el)) continue;
          if (shape.height > 90) {
            // Nothing shows past a dialog's edge, so there the bow keeps to the lane.
            const unit = isDialog ? (lane / 2 - 2) / 1.06 : Math.max(35, lane * 0.82);
            const y = shape.y + unit * (isDialog ? 0.6 : 0.46) + (isDialog ? 8 : 0);
            const isClear = !isTaken(root, toLeft(x - unit * 1.06), toTop(y - unit * 0.6), toLeft(x + unit * 1.06), toTop(y + unit * 0.42));
            if (isClear && unit > 20) bow = {x, y, unit};
          }
          next.set(shape.el, {x, width, seed: seed(shape.el), bow});
        }
        found = next;
      }
    },
  };
}

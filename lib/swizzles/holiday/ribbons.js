import { BOW } from './bow.js';
/** The same for the same words, so a gift looks the same on every visit. */
function hashOf(text) {
    let h = 2166136261;
    for (let i = 0; i < Math.min(text.length, 40); i++)
        h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return (h >>> 0) % 9973;
}
/**
 * Is there anything to read or press in this box, in window pixels? `itself` does not count, nor do
 * fills: they run on, unseen, past the groove that clips them.
 */
export function isTaken(root, left, top, right, bottom, itself) {
    const meets = (box) => box.width > 1 && box.left < right && box.right > left && box.top < bottom && box.bottom > top;
    const range = document.createRange();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        const { nodeValue, parentElement } = walker.currentNode;
        if (!nodeValue.trim() || !meets(parentElement.getBoundingClientRect()) || parentElement.closest('style,dialog,[popover]'))
            continue;
        range.selectNodeContents(walker.currentNode);
        if (meets(range.getBoundingClientRect()))
            return true;
    }
    return [...root.querySelectorAll('button,input,textarea,[role="button"],[data-skeu-lit]:not([data-skeu-lit="sheet"],[data-skeu-lit="fill"])')]
        .some(el => el !== itself && !(itself && el.parentElement === itself && el.tagName === 'INPUT') && !el.closest('dialog,[popover]') && meets(el.getBoundingClientRect()));
}
/**
 * Which parcels are tied, and how. The theme decides: it leaves a clear lane,
 * `--skeu-ribbon-lane`, down the end side of a card, and a ribbon lies in it.
 * A card one can choose is tied when it is chosen.
 */
export function createRibbons() {
    const drawn = new WeakMap();
    const seeds = new WeakMap();
    let found = new Map();
    let foundFor = '';
    let version = 0;
    const seed = (el) => {
        let value = seeds.get(el);
        if (value === undefined)
            seeds.set(el, (value = hashOf(el.textContent ?? '')));
        return value;
    };
    return {
        seed,
        version: () => version,
        pictureOf: (x, y, unit) => [x + BOW.left * unit, y + BOW.top * unit, (BOW.right - BOW.left) * unit, (BOW.bottom - BOW.top) * unit],
        find: (shape) => found.get(shape.el) ?? null,
        /** Returns true while a ribbon is being drawn round. */
        update(frame) {
            const sheets = frame.shapes.filter(({ kind }) => kind === 'sheet');
            const layout = [frame.sceneWidth, frame.sceneHeight, ...sheets.map(({ id, x, y, width, height, on }) => [id, x, y, width, height, on > 0.5].join())].join(';');
            let isMoving = false;
            if (layout !== foundFor) {
                foundFor = layout;
                version++;
                const next = new Map();
                for (const shape of sheets) {
                    const style = getComputedStyle(shape.el);
                    const lane = parseFloat(style.getPropertyValue('--skeu-ribbon-lane')) ? parseFloat(style.paddingInlineEnd) : 0;
                    if (!lane)
                        continue;
                    const isChoice = shape.el.hasAttribute('data-selected');
                    const isLeft = style.direction === 'rtl';
                    const x = isLeft ? shape.x + lane / 2 : shape.x + shape.width - lane / 2;
                    const width = Math.max(14, lane * 0.4);
                    let bow = null;
                    const root = shape.el.closest('[data-skeu-scene]');
                    const box = shape.el.getBoundingClientRect();
                    const [left, top] = [box.left - shape.x, box.top - shape.y];
                    // Something too wide for its card has run into the lane: leave it be.
                    if (isTaken(shape.el, left + x - width / 2, box.top, left + x + width / 2, box.bottom, shape.el))
                        continue;
                    if (!isChoice && shape.height > 90) {
                        const unit = Math.max(35, lane * 0.82);
                        const y = shape.y + unit * 0.46;
                        const isClear = !isTaken(root, left + x - unit * 1.06, top + y - unit * 0.6, left + x + unit * 1.06, top + y + unit * 0.42);
                        if (isClear)
                            bow = { x, y, unit };
                    }
                    next.set(shape.el, { x, width, drawn: 1, seed: seed(shape.el), bow });
                }
                found = next;
            }
            for (const shape of sheets) {
                const tied = found.get(shape.el);
                if (!tied)
                    continue;
                const goal = shape.el.hasAttribute('data-selected') ? Number(shape.el.dataset.selected === 'true') : 1;
                const from = drawn.get(shape.el) ?? goal;
                // Pulled round quickly, and slipped off faster still.
                const step = frame.reducesMotion ? 1 : frame.dt / (goal ? 0.34 : 0.2);
                const now = goal > from ? Math.min(goal, from + step) : Math.max(goal, from - step);
                drawn.set(shape.el, now);
                tied.drawn = now * now * (3 - 2 * now);
                if (now !== goal)
                    isMoving = true;
                if (now !== from)
                    version++;
            }
            return isMoving;
        },
    };
}

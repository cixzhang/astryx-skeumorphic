import { canStick, parseColor, READING } from './tracker.js';
/** What an app's own box was found to be: `card` or `inset`. */
export const BOX = 'data-_skeu-box';
const ASK = 'data-_skeu-ask';
/** Hands out a theme's colours as this element has them, resolved for its mode, in properties that show nothing. */
export const BOXES_CSS = `[${ASK}] {
  column-rule-color: var(--color-background-card) !important;
  text-decoration-color: var(--color-background-surface) !important;
  outline-color: var(--color-background-muted) !important;
}
`;
/** Astryx parts that hold what an app puts in them. A box in any other is Astryx's own. */
export const HOLDS = ['app-shell', 'layout', 'layout-header', 'layout-content', 'layout-panel', 'layout-footer', 'card', 'section', 'stack', 'stack-item', 'grid', 'grid-span', 'center', 'dialog', 'drawer', 'bottom-sheet', 'popover', 'scrollable-area', 'collapsible-content', 'list-item', 'carousel-scroller', 'theme']
    .map(name => `astryx-${name}`);
export const isAstryx = (el) => /(^|\s)astryx-/.test(el.getAttribute('class') ?? '');
/** Smaller than this it is a chip or a swatch, and squarer than this a pane or a row. */
const LEAST = { width: 96, height: 44, radius: 6 };
const isSame = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 0.006);
/**
 * Whether it lies over something beside it. The canvas is under both, so a
 * drawn box would let that show through, unless `isDrawn` says it is in there too.
 */
export function liesOver(el, root, isDrawn = () => false) {
    const box = el.getBoundingClientRect();
    for (let up = el; up !== root && up.parentElement; up = up.parentElement) {
        const { position } = getComputedStyle(up);
        if (position === 'fixed' || (position === 'sticky' && canStick(up)))
            return true;
        let isBefore = true;
        for (const other of up.parentElement.children) {
            if (other === up) {
                // What comes later lies on top, unless this is lifted out.
                if (position !== 'absolute')
                    break;
                isBefore = false;
                continue;
            }
            if (other.hasAttribute('data-_skeu-canvas') || isDrawn(other))
                continue;
            const { left, right, top, bottom } = other.getBoundingClientRect();
            const [across, down] = [Math.min(right, box.right) - Math.max(left, box.left), Math.min(bottom, box.bottom) - Math.max(top, box.top)];
            if (across > 2 && down > 2 && (isBefore || !up.contains(other)))
                return true;
        }
    }
    return false;
}
/**
 * How far in from its edges the nearest thing in a card lies, in CSS pixels, so
 * a material knows how wide a rim may be. What only wraps other things and has
 * no paint of its own does not count.
 */
export function readRoom(card) {
    const box = card.getBoundingClientRect();
    let room = Math.min(box.width, box.height) / 2;
    const range = document.createRange();
    const look = (parent, depth) => {
        for (const node of parent.childNodes) {
            let boxes = [];
            if (node instanceof Text) {
                if (!node.data.trim())
                    continue;
                range.selectNodeContents(node);
                boxes = range.getClientRects();
            }
            else if (node instanceof Element) {
                const each = node.getBoundingClientRect();
                if (!each.width || !each.height || node.hasAttribute('data-_skeu-canvas'))
                    continue;
                // Nothing in it is nearer than it is itself.
                if (Math.min(each.left - box.left, box.right - each.right, each.top - box.top, box.bottom - each.bottom) >= room)
                    continue;
                const style = getComputedStyle(node);
                const isBare = node instanceof HTMLElement && !node.matches('img,video,canvas,iframe,object,input,textarea,select,[data-_skeu-lit]') &&
                    style.backgroundImage === 'none' && parseColor(style.backgroundColor)[3] < 0.02;
                // One with nothing in it does not show at all.
                if (isBare && !node.firstChild)
                    continue;
                if (isBare && depth < 8) {
                    look(node, depth + 1);
                    continue;
                }
                boxes = [each];
            }
            for (const { left, right, top, bottom, width } of boxes) {
                if (width)
                    room = Math.min(room, left - box.left, box.right - right, top - box.top, box.bottom - bottom);
            }
        }
    };
    look(card, 0);
    return Math.max(0, room);
}
/**
 * Finds the cards an app has made itself: rounded boxes in the theme's own card
 * colour, and in its muted one, which are cut into the page. A box in another
 * colour, or one that this gets wrong, says so with `data-skeu-shape`.
 */
export function createBoxes(root) {
    let marked = new Set();
    const scan = () => {
        // They paint themselves again to be read. This is done at once, so nothing of it is seen.
        const uncovered = [...marked].map(el => [el, el.getAttribute('data-_skeu-lit')]);
        for (const [el] of uncovered) {
            el.setAttribute(READING, '');
            el.removeAttribute('data-_skeu-lit');
        }
        const found = new Map();
        const asked = [];
        for (const el of root.querySelectorAll('div,section,article,aside,main,form,fieldset,figure,ul,ol,li,nav,header,footer')) {
            if (el.offsetWidth < LEAST.width || el.offsetHeight < LEAST.height || isAstryx(el))
                continue;
            if (el.matches('[data-skeu-shape],[data-astryx-field-frame],[popover]') || el.closest('[data-skeu-shape="none"]'))
                continue;
            if (el.matches('[role]:not([role="group"],[role="region"],[role="article"],[role="list"],[role="listitem"],[role="none"],[role="presentation"])'))
                continue;
            const style = getComputedStyle(el);
            if (parseFloat(style.borderTopLeftRadius) < LEAST.radius || style.backgroundImage !== 'none' || parseColor(style.backgroundColor)[3] < 0.02)
                continue;
            const host = el.parentElement.closest('[class*="astryx-"]');
            if (host && root.contains(host) && isAstryx(host) && !HOLDS.some(name => host.classList.contains(name)))
                continue;
            asked.push(el);
        }
        for (const el of asked) {
            el.setAttribute(READING, '');
            el.setAttribute(ASK, '');
        }
        for (const el of asked) {
            const { backgroundColor, columnRuleColor, textDecorationColor, outlineColor } = getComputedStyle(el);
            const paint = parseColor(backgroundColor);
            // Some themes have one colour for two of these. A surface with rounded corners is the least sure of them.
            const kind = [[columnRuleColor, 'card'], [outlineColor, 'inset'], [textDecorationColor, 'card']].find(([color]) => isSame(paint, parseColor(color)))?.[1];
            if (kind && !liesOver(el, root))
                found.set(el, kind);
        }
        for (const el of asked)
            el.removeAttribute(ASK);
        for (const [el, lit] of uncovered)
            if (lit !== null)
                el.setAttribute('data-_skeu-lit', lit);
        const all = new Set([...marked, ...asked]);
        for (const el of all)
            void getComputedStyle(el).backgroundColor;
        for (const el of all)
            el.removeAttribute(READING);
        for (const el of marked)
            if (!found.has(el))
                el.removeAttribute(BOX);
        for (const [el, kind] of found)
            if (el.getAttribute(BOX) !== kind)
                el.setAttribute(BOX, kind);
        marked = new Set(found.keys());
    };
    const dispose = () => {
        for (const el of marked)
            el.removeAttribute(BOX);
        marked.clear();
    };
    return { scan, dispose };
}

import { canStick, parseColor, READING } from './tracker.js';
/** On a flat background that steps aside, so that the canvas behind it shows. */
const CLEAR = 'data-_skeu-clear';
export const GROUNDS_CSS = `[${CLEAR}] { background-color: transparent !important; }\n`;
/** The colours a theme gives to pages. Its text is made to be read on them, so it is on the drawn ground too. */
const PAGE_COLORS = ['--color-background-body', '--color-background-surface', '--color-background-card'];
/** Smaller than this part of the window, a flat patch of page colour is something in its own right. */
const LEAST = 0.02;
const PAGE = '[data-skeu-shape="page"]';
const isSame = (a, b) => a.every((value, i) => Math.abs(value - b[i]) < 0.006);
/**
 * Finds what an app paints as page: its own frame, panes and bars in one of the
 * theme's page colours, with square corners. They would hide the canvas, and
 * all that is on them would keep its CSS look. An app marks a page of any other
 * colour with `data-skeu-shape="page"`. What the page scrolls under stays solid.
 */
export function createGrounds(root, parts, token) {
    let cleared = [];
    /** Looks again. Returns true if any have come or gone. */
    const scan = () => {
        const theme = root.closest('[data-astryx-theme]')?.getAttribute('data-astryx-theme');
        // Uncover them all first. This is read at once, so nothing of it is seen.
        for (const el of cleared) {
            el.setAttribute(READING, '');
            el.removeAttribute(CLEAR);
        }
        const colors = PAGE_COLORS.map(token);
        const least = innerWidth * innerHeight * LEAST;
        const found = [];
        const look = (parent) => {
            for (const el of parent.children) {
                if (!(el instanceof HTMLElement) || el.matches(`${parts},canvas,dialog,[popover]`))
                    continue;
                // Another theme's colours are not this one's pages.
                if ((el.getAttribute('data-astryx-theme') ?? theme) !== theme)
                    continue;
                const style = getComputedStyle(el);
                const isMarked = el.matches(PAGE);
                // What is smaller holds nothing bigger. An element with no box of its own may.
                if (style.display !== 'contents' && !isMarked && el.offsetWidth * el.offsetHeight < least && !el.querySelector(PAGE))
                    continue;
                if (style.position === 'fixed' || (style.position === 'sticky' && canStick(el)))
                    continue;
                const color = parseColor(style.backgroundColor);
                if (color[3] > 0 || style.backgroundImage !== 'none') {
                    const isPage = isMarked || (color[3] > 0.99 && parseFloat(style.borderTopLeftRadius) < 1 && colors.some(each => isSame(each, color)));
                    // A picture, or a colour of the app's own, hides the canvas from all that is in it.
                    if (!isPage || style.backgroundImage !== 'none')
                        continue;
                    found.push(el);
                }
                look(el);
            }
        };
        look(root);
        for (const el of found) {
            el.setAttribute(READING, '');
            el.setAttribute(CLEAR, '');
        }
        const all = new Set([...cleared, ...found]);
        // Reading a style applies the change while transitions are still off.
        for (const el of all)
            void getComputedStyle(el).backgroundColor;
        for (const el of all)
            el.removeAttribute(READING);
        const hasChanged = found.length !== cleared.length || found.some((el, i) => el !== cleared[i]);
        cleared = found;
        return hasChanged;
    };
    const dispose = () => {
        for (const el of cleared)
            el.removeAttribute(CLEAR);
        cleared = [];
    };
    return { scan, dispose };
}

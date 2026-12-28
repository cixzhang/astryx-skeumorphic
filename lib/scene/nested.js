import { themed } from './attach.js';
import { ICONS_CSS } from './icons.js';
import { createLayers } from './layers.js';
import { PICTURES_CSS } from './pictures.js';
import { createReader } from './reader.js';
import { LIT_CSS } from './tracker.js';
/** What a theme inside the page is drawn on: its outermost cards and banners. */
const SHEETS = [
    ['.astryx-card:not([data-variant="transparent"],[data-variant="muted"])', 'card'],
    ['.astryx-banner', 'banner'],
];
const ANY_SHEET = SHEETS.map(([selector]) => selector).join();
const themeOf = (el) => el?.closest('[data-astryx-theme]')?.getAttribute('data-astryx-theme');
/**
 * Draws the cards and banners inside `root`, each with the look that has the
 * name of the theme it is in. However many themes there are, they share one
 * WebGL canvas. `pageLook` says that the page itself is drawn, and so whatever is in
 * the page's own theme is too. Nested themes of one name must share a mode.
 */
export function mountNested(root, looks, pageLook) {
    const holder = document.createElement('div');
    const style = document.createElement('style');
    // The canvas is placed in its element, which a theme may have left unplaced.
    style.textContent = `${LIT_CSS}${ICONS_CSS}${PICTURES_CSS}:where([data-_skeu-scene='layer']) { position: relative; }\n`;
    const names = Object.keys(looks);
    for (const name of names) {
        const { css, defs = '' } = looks[name];
        if (css)
            style.textContent += themed(css, name);
        holder.insertAdjacentHTML('beforeend', defs);
    }
    const added = [style, ...holder.children];
    document.head.append(style);
    document.body.append(...added.slice(1));
    const sources = names.map((name) => {
        const reader = createReader();
        const { draw, extraParts, givesLight, icons, pictures, followsScroll, followsTouch, hasLooseEdges } = looks[name];
        return {
            material: draw,
            extraParts,
            givesLight,
            icons,
            pictures,
            isInPage: true,
            followsScroll,
            followsTouch,
            hasLooseEdges,
            find: () => {
                if (pageLook && themeOf(root) === name)
                    return [];
                return [...root.querySelectorAll(ANY_SHEET)]
                    .filter(el => themeOf(el) === name && !el.parentElement.closest(`${ANY_SHEET},dialog,[popover]`))
                    .map(el => [el, SHEETS.find(([selector]) => el.matches(selector))[1]]);
            },
            look: reader.read,
            forget: reader.forget,
        };
    });
    const layers = createLayers(sources);
    const abort = new AbortController();
    const plain = [matchMedia('(prefers-contrast: more)'), matchMedia('(forced-colors: active)')];
    const update = () => (plain.some(({ matches }) => matches) ? layers.stop() : layers.start());
    for (const query of plain)
        query.addEventListener('change', update, { signal: abort.signal });
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', layers.recolor, { signal: abort.signal });
    update();
    return () => {
        abort.abort();
        layers.dispose();
        added.forEach(el => el.remove());
    };
}

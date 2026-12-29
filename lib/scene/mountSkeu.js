import { mountScene } from './attach.js';
import { mountNested } from './nested.js';
const MAIN = '.astryx-app-shell .astryx-layout-content[role="main"]';
/** An app with no shell is what it renders at its top: of several elements, the biggest. */
function findApp(root) {
    const tops = [];
    const collect = (el) => {
        for (const child of el.children) {
            if (!(child instanceof HTMLElement) || child.matches('dialog,[popover],[data-skeu],script,style'))
                continue;
            // It has no box to draw in, but what is in it may.
            if (getComputedStyle(child).display === 'contents')
                collect(child);
            else
                tops.push(child);
        }
    };
    collect(root);
    const area = (el) => el.offsetWidth * el.offsetHeight;
    return tops.sort((a, b) => area(b) - area(a)).slice(0, 1);
}
/** Draws the app in `root`, which is marked with `data-skeu`. Returns the clean-up. */
export function mountApp(root, look, onStatus) {
    const mounted = new Map();
    // A shell can come late, or be replaced by another.
    const sync = () => {
        const shells = [...root.querySelectorAll(MAIN)]
            // One inside another is part of what that one draws.
            .filter(main => main.closest('[data-skeu]') === root && !main.parentElement.closest(MAIN));
        const mains = new Set(shells.length ? shells : findApp(root));
        for (const [main, dispose] of mounted) {
            if (mains.has(main))
                continue;
            dispose();
            mounted.delete(main);
        }
        for (const main of mains)
            if (!mounted.has(main))
                mounted.set(main, mountScene(main, look, onStatus));
    };
    const changes = new MutationObserver(sync);
    changes.observe(root, { subtree: true, childList: true });
    sync();
    return () => {
        changes.disconnect();
        mounted.forEach(dispose => dispose());
    };
}
/**
 * Does what `Skeu` does, for an app that loads it later or has no place for a
 * wrapper. `root` is any element around the app, such as the one it is rendered
 * into. Call it once the theme is on the page. Returns the clean-up, which leaves
 * the page as it was: call that first to change the look.
 */
export function mountSkeu(root, { look, looks, onStatus }) {
    const isMarked = root.hasAttribute('data-skeu');
    if (!isMarked)
        root.setAttribute('data-skeu', '');
    const disposers = [look && mountApp(root, look, onStatus), looks && mountNested(root, looks, !!look)];
    return () => {
        for (const dispose of disposers.splice(0))
            if (dispose)
                dispose();
        if (!isMarked)
            root.removeAttribute('data-skeu');
    };
}

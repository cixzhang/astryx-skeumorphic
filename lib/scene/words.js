import { plotOf } from './pictures.js';
import { readScene } from './tracker.js';
/** Seconds after which the words are looked for again, in case they moved on their own. */
const STALE = 2;
/** Finds the words and charts that lie straight on the page's ground. Those on a drawn part are left out. */
export function createWords(root) {
    let found = [];
    let foundFor = '';
    const find = () => {
        const origin = readScene(root);
        const range = document.createRange();
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        found = [];
        while (walker.nextNode()) {
            const parent = walker.currentNode.parentElement;
            if (!walker.currentNode.nodeValue.trim() || parent.closest('style,[data-_skeu-lit],dialog,[popover]'))
                continue;
            range.selectNodeContents(walker.currentNode);
            const box = range.getBoundingClientRect();
            if (box.width < 2)
                continue;
            found.push({ left: box.left - origin.left, right: box.right - origin.left, top: box.top - origin.top, bottom: box.bottom - origin.top });
        }
        for (const svg of root.querySelectorAll('svg')) {
            const plot = svg.closest('[data-_skeu-lit],dialog,[popover]') ? null : plotOf(svg);
            if (!plot)
                continue;
            const box = plot.getBoundingClientRect();
            found.push({ left: box.left - origin.left, right: box.right - origin.left, top: box.top - origin.top, bottom: box.bottom - origin.top });
        }
    };
    /** They move only when the layout does, so most calls answer from memory. */
    return ({ shapes, sceneWidth, sceneHeight }) => {
        const layout = [shapes.length, sceneWidth, sceneHeight, Math.floor(performance.now() / 1000 / STALE)].join();
        if (layout !== foundFor) {
            foundFor = layout;
            find();
        }
        return found;
    };
}

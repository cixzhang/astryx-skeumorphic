const fraction = (x) => x - Math.floor(x);
const random = (n) => fraction(Math.sin(n * 127.1 + 3.7) * 43758.5453);
/** After this long with nothing happening the lamps hold still, and the page sleeps. */
const AWAKE = 24;
const EASES = 5;
const WARM = [1, 0.6, 0.28];
const TINTS = [WARM, WARM, WARM, [1, 0.52, 0.22], [0.95, 0.3, 0.2], [0.42, 0.62, 0.36]];
/** Where the words straight on the ground are, in scene pixels. */
function findWords(root) {
    const origin = root.getBoundingClientRect();
    const range = document.createRange();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const words = [];
    while (walker.nextNode()) {
        const parent = walker.currentNode.parentElement;
        if (!walker.currentNode.nodeValue.trim() || parent.closest('style,[data-skeu-lit],dialog,[popover]'))
            continue;
        range.selectNodeContents(walker.currentNode);
        const box = range.getBoundingClientRect();
        if (box.width > 1)
            words.push({ left: box.left - origin.left, right: box.right - origin.left, top: box.top - origin.top, bottom: box.bottom - origin.top });
    }
    return words;
}
/** Strings of small lamps hung far behind everything, breathing very slowly. */
export function createLights() {
    let phase = 0;
    /** When something last happened, by the clock: a slow machine rests on time too. */
    let since = 0;
    let signature = '';
    let words = [];
    let wordsFor = '';
    // A machine that cannot keep up gets lamps that hold still.
    let pace = 16;
    let last = 0;
    return {
        update(frame) {
            if (!frame.isDark)
                return false;
            const now = [frame.view.y, frame.sceneWidth, frame.sceneHeight, frame.shapes.length, frame.pointer?.x.toFixed(0), frame.pointer?.y.toFixed(0), frame.taps.length].join();
            const clock = performance.now();
            if (now !== signature)
                since = clock;
            signature = now;
            const idle = (clock - since) / 1000;
            if (clock - last < 500)
                pace += (clock - last - pace) * 0.05;
            last = clock;
            if (frame.reducesMotion || pace > 50)
                return false;
            phase += frame.dt * Math.min(1, Math.max(0, (AWAKE - idle) / EASES));
            return idle < AWAKE;
        },
        lamps(frame, root) {
            // Words move only when the layout does; look again now and then anyway.
            const layout = [frame.sceneWidth, frame.sceneHeight, frame.shapes.length, Math.floor(performance.now() / 2000)].join();
            if (layout !== wordsFor) {
                wordsFor = layout;
                words = findWords(root);
            }
            const { sceneWidth: width, view } = frame;
            const lamps = [];
            // One string every so often down the page, each sagging its own way.
            for (let row = 0; row * 520 - 40 < view.y + view.height; row++) {
                const top = row * 520 + 26;
                const count = Math.max(5, Math.round(width / 92));
                for (let i = 0; i <= count; i++) {
                    const id = row * 100 + i;
                    const t = (i + (random(id) - 0.5) * 0.5) / count;
                    const span = 2.2 + random(row + 40);
                    const sag = 1 - (2 * fraction(t * span + random(row)) - 1) ** 2;
                    const x = t * width;
                    const y = top + sag * (60 + 50 * random(row + 9)) + (random(id + 0.5) - 0.5) * 16;
                    const radius = 9 + 13 * random(id + 0.25);
                    if (y + radius * 2 < view.y || y - radius * 2 > view.y + view.height)
                        continue;
                    let clear = 1;
                    for (const { left, right, top, bottom } of words) {
                        const gap = Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom)) - radius;
                        clear = Math.min(clear, Math.max(0.1, gap / 30));
                    }
                    const breath = 1 + 0.22 * Math.sin(phase * (0.35 + 0.3 * random(id + 0.7)) + 6.28 * random(id + 0.1));
                    lamps.push({ x, y, radius, tint: TINTS[Math.floor(random(id + 0.9) * TINTS.length)], glow: 0.15 * clear * breath * Math.exp(-row * 0.3) });
                }
            }
            return lamps;
        },
    };
}

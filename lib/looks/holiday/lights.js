const fraction = (x) => x - Math.floor(x);
const random = (n) => fraction(Math.sin(n * 127.1 + 3.7) * 43758.5453);
/** After this long with nothing happening the lamps hold still, and the page sleeps. */
const AWAKE = 24;
const EASES = 5;
/** How long a page may take to get going, in milliseconds. */
const STARTS = 2000;
const TINTS = [[1, 0.6, 0.28], [1, 0.52, 0.22]];
/** A string of small lamps hung far behind everything, breathing very slowly. */
export function createLights() {
    let phase = 0;
    /** When something last happened, by the clock: a slow machine rests on time too. */
    let since = 0;
    let signature = '';
    // A machine that cannot keep up gets lamps that hold still. Every machine is
    // slow while the page starts, so that does not count.
    let pace = 16;
    let born = 0;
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
            born ||= clock;
            if (clock - born > STARTS && clock - last < 500)
                pace += (clock - last - pace) * 0.05;
            last = clock;
            if (frame.reducesMotion || pace > 50)
                return false;
            phase += frame.dt * Math.min(1, Math.max(0, (AWAKE - idle) / EASES));
            return idle < AWAKE;
        },
        lamps(frame) {
            const words = frame.words();
            const { sceneWidth: width, view } = frame;
            const lamps = [];
            // One string, high on the page, sagging its own way. Below it the room is dark.
            const top = 26;
            const count = Math.max(4, Math.round(width / 130));
            for (let i = 0; i <= count; i++) {
                const t = (i + (random(i) - 0.5) * 0.5) / count;
                const span = 2.2 + random(40);
                const sag = 1 - (2 * fraction(t * span + random(0)) - 1) ** 2;
                const x = t * width;
                const y = top + sag * (60 + 50 * random(9)) + (random(i + 0.5) - 0.5) * 16;
                const radius = 9 + 13 * random(i + 0.25);
                if (y + radius * 2 < view.y || y - radius * 2 > view.y + view.height)
                    continue;
                let clear = 1;
                for (const { left, right, top, bottom } of words) {
                    const gap = Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom)) - radius;
                    clear = Math.min(clear, Math.max(0.1, gap / 30));
                }
                const breath = 1 + 0.22 * Math.sin(phase * (0.35 + 0.3 * random(i + 0.7)) + 6.28 * random(i + 0.1));
                lamps.push({ x, y, radius, tint: TINTS[Math.floor(random(i + 0.9) * TINTS.length)], glow: 0.15 * clear * breath });
            }
            return lamps;
        },
    };
}

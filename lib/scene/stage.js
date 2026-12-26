import { createKit } from './kit.js';
import { createLayers } from './layers.js';
import { createTracker, parseColor, readScene } from './tracker.js';
/** Drawn past the window's top and bottom, so a scroll shows no bare edge. */
const OVERSCAN = 240;
/** Most pixels a canvas may hold; past this it is drawn softer, not slower. */
const MAX_PIXELS = 9_000_000;
/** How long to keep measuring after an event, to follow CSS transitions. */
const FOLLOW_MS = 500;
/** Runs one material on one canvas. Returns the clean-up. */
export function createStage(root, canvas, material, extraParts, onStatus) {
    let status = null;
    const report = (next) => {
        if (next !== status)
            onStatus?.((status = next));
    };
    const media = {
        contrast: matchMedia('(prefers-contrast: more)'),
        forced: matchMedia('(forced-colors: active)'),
        motion: matchMedia('(prefers-reduced-motion: reduce)'),
        dark: matchMedia('(prefers-color-scheme: dark)'),
    };
    const page = root.closest('.astryx-app-shell') ?? root.parentElement;
    const tracker = createTracker(root, extraParts);
    const abort = new AbortController();
    const { signal } = abort;
    let gl = null;
    let drawer = null;
    let raf = 0;
    let last = 0;
    let time = 0;
    let followUntil = 0;
    let needsScan = true;
    let isVisible = true;
    let pointerGoal = null;
    let pointer = null;
    let taps = [];
    const stop = () => {
        cancelAnimationFrame(raf);
        raf = 0;
        tracker.dispose();
        layers.stop();
        canvas.style.display = 'none';
    };
    const start = () => {
        if (media.contrast.matches || media.forced.matches) {
            stop();
            return report('contrast');
        }
        if (!drawer) {
            gl ??= canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
            if (!gl)
                return report('unsupported');
            if (gl.isContextLost())
                return report('lost');
            try {
                drawer = material(createKit(gl));
            }
            catch (error) {
                // A driver that rejects a shader gets the CSS look, not a blank page.
                console.error(error);
                return report('failed');
            }
        }
        report('drawn');
        needsScan = true;
        layers.start();
        follow();
    };
    /** Draws the next frame, and keeps going for as long as things may move. */
    const follow = (ms = FOLLOW_MS) => {
        followUntil = Math.max(followUntil, performance.now() + ms);
        if (!raf && drawer && isVisible && !document.hidden && !media.contrast.matches && !media.forced.matches) {
            last = performance.now();
            raf = requestAnimationFrame(tick);
        }
    };
    const tick = (now) => {
        raf = 0;
        if (!gl || !drawer)
            return;
        const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
        last = now;
        if (!media.motion.matches)
            time += dt;
        const box = readScene(root);
        // A scroller is as long as what it holds, not counting the canvas.
        if (box.top !== root.getBoundingClientRect().top || root.scrollHeight > root.clientHeight + 1) {
            for (const child of root.children) {
                if (child !== canvas)
                    box.height = Math.max(box.height, child.getBoundingClientRect().bottom - box.top);
            }
        }
        // The page may be taller than its content; the ground runs to the end.
        box.height = Math.max(box.height, (page?.getBoundingClientRect().bottom ?? 0) - box.top);
        const top = Math.max(0, -box.top - OVERSCAN);
        const bottom = Math.min(box.height, innerHeight - box.top + OVERSCAN);
        const view = { x: 0, y: Math.floor(top), width: box.width, height: Math.ceil(bottom - Math.floor(top)) };
        if (view.width < 1 || view.height < 1)
            return;
        if (needsScan) {
            needsScan = false;
            tracker.scan();
        }
        const { shapes, isSettled } = tracker.measure(dt);
        const dpr = Math.min(devicePixelRatio, 2, Math.sqrt(MAX_PIXELS / (view.width * view.height)));
        const [width, height] = [Math.round(view.width * dpr), Math.round(view.height * dpr)];
        if (canvas.width !== width || canvas.height !== height)
            Object.assign(canvas, { width, height });
        Object.assign(canvas.style, {
            display: 'block', top: `${view.y}px`, width: `${view.width}px`, height: `${view.height}px`,
        });
        if (pointerGoal) {
            const k = pointer && !media.motion.matches ? 1 - Math.exp(-dt / 0.12) : 1;
            const from = pointer ?? pointerGoal;
            pointer = { x: from.x + (pointerGoal.x - from.x) * k, y: from.y + (pointerGoal.y - from.y) * k };
            if (Math.hypot(pointerGoal.x - pointer.x, pointerGoal.y - pointer.y) > 0.5)
                followUntil = Math.max(followUntil, now + 50);
        }
        taps = taps.map(tap => ({ ...tap, age: tap.age + dt })).filter(tap => tap.age < 4);
        const isMoving = drawer.draw({
            shapes, view, dpr, time, dt, pointer, taps,
            sceneWidth: box.width,
            sceneHeight: box.height,
            ...look(),
        });
        tracker.cover();
        if (isMoving || !isSettled || now < followUntil)
            raf = requestAnimationFrame(tick);
    };
    // A custom property comes back as written, `light-dark()` and all, so a
    // colour has to pass through a real one to be resolved.
    let tokens = new Map();
    const readToken = (name) => {
        let color = tokens.get(name);
        if (!color) {
            const before = root.style.columnRuleColor;
            root.style.columnRuleColor = `var(${name})`;
            color = parseColor(getComputedStyle(root).columnRuleColor);
            root.style.columnRuleColor = before;
            tokens.set(name, color);
        }
        return color;
    };
    const look = () => {
        const { colorScheme } = getComputedStyle(root);
        return {
            isDark: colorScheme.includes('dark') && !(colorScheme.includes('light') && !media.dark.matches),
            reducesMotion: media.motion.matches,
            ground: readToken('--color-background-body'),
            token: readToken,
        };
    };
    const layers = createLayers({ root, material, extraParts, look });
    const recolor = () => {
        tokens = new Map();
        tracker.repaint();
        needsScan = true;
        layers.recolor();
        follow();
    };
    const mutations = new MutationObserver(list => {
        // The scene's own marks and the canvas are not news.
        const news = list.filter(({ target, attributeName }) => target !== canvas && target !== root && !target.hasAttribute('data-skeu-canvas') && !attributeName?.startsWith('data-skeu'));
        if (!news.length)
            return;
        if (news.some(({ type, attributeName }) => type === 'childList' || attributeName !== 'style'))
            needsScan = true;
        follow();
    });
    mutations.observe(root, { subtree: true, childList: true, attributes: true });
    const ancestors = new MutationObserver(recolor);
    for (let up = root.parentElement; up; up = up.parentElement) {
        ancestors.observe(up, { attributes: true, attributeFilter: ['data-theme', 'data-astryx-theme', 'data-astryx-media', 'class', 'style'] });
    }
    const sizes = new ResizeObserver(() => follow());
    sizes.observe(root);
    if (page)
        sizes.observe(page);
    const sight = new IntersectionObserver(([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible)
            follow();
        else {
            cancelAnimationFrame(raf);
            raf = 0;
        }
    }, { rootMargin: `${OVERSCAN}px` });
    sight.observe(root);
    const listen = (target, names, run) => names.forEach(name => target.addEventListener(name, run, { signal, passive: true, capture: true }));
    const toScene = (event) => {
        const box = readScene(root);
        return { x: event.clientX - box.left, y: event.clientY - box.top };
    };
    listen(window, ['scroll', 'resize'], () => follow());
    listen(window, ['pointermove'], event => {
        if (event.pointerType !== 'mouse')
            return;
        pointerGoal = toScene(event);
        follow(120);
    });
    listen(root, ['pointerdown'], event => {
        taps = [...taps.slice(-3), { ...toScene(event), age: 0 }];
        follow();
    });
    listen(window, ['pointerup', 'pointercancel', 'keydown', 'keyup', 'focusin', 'focusout'], () => follow());
    listen(root, ['transitionrun', 'transitionend', 'animationstart', 'input', 'change'], () => follow());
    listen(document, ['visibilitychange'], () => follow());
    for (const query of [media.contrast, media.forced])
        listen(query, ['change'], start);
    listen(media.motion, ['change'], () => follow());
    listen(media.dark, ['change'], recolor);
    listen(canvas, ['webglcontextrestored'], () => {
        drawer = null;
        start();
    });
    canvas.addEventListener('webglcontextlost', event => {
        // Without this the browser never offers the context back.
        event.preventDefault();
        drawer = null;
        stop();
        report('lost');
    }, { signal });
    document.fonts.ready.then(() => !signal.aborted && follow());
    start();
    return () => {
        abort.abort();
        mutations.disconnect();
        ancestors.disconnect();
        sizes.disconnect();
        sight.disconnect();
        stop();
        layers.dispose();
        drawer?.dispose?.();
        drawer = null;
        // A browser keeps only so many, and each change of look asks for more.
        gl?.getExtension('WEBGL_lose_context')?.loseContext();
    };
}

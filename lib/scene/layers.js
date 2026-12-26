import { createKit } from './kit.js';
import { createTracker } from './tracker.js';
/**
 * What opens above the page. The page's canvas is under these, so each gets a
 * small canvas of its own. Tooltips are too small and brief to need one.
 */
const SURFACES = [
    ['dialog.astryx-dialog, dialog.astryx-alert-dialog', 'dialog'],
    ['.astryx-popover', 'popover'],
    ['.astryx-hover-card', 'popover'],
    ['.astryx-context-menu', 'popover'],
    ['.astryx-toast', 'toast'],
    ['.astryx-drawer, .astryx-mobile-nav-drawer', 'drawer'],
    ['.astryx-bottom-sheet', 'drawer'],
];
const ANY_SURFACE = SURFACES.map(([selector]) => selector).join(',');
/** Room round each layer in the shared drawing, for shadows that spill. */
const GAP = 32;
/** The drawing grows in steps, so a layer that changes size does not remake it. */
const STEP = 128;
const FOLLOW_MS = 500;
/**
 * Draws dialogs, menus, lists and toasts with the page's material. All open
 * layers share one WebGL canvas, laid side by side in it, and each is copied
 * into a plain canvas behind that layer's content. It is made ready while the
 * page is idle, so a layer is drawn in the first frame it shows.
 */
export function createLayers({ root, material, extraParts, look }) {
    const source = document.createElement('canvas');
    // Materials may look at what the canvas is in. Here, that is nothing.
    document.createElement('div').append(source);
    const abort = new AbortController();
    const { signal } = abort;
    const layers = new Map();
    let gl = null;
    let drawer = null;
    let isOn = false;
    let raf = 0;
    let idle = 0;
    let last = 0;
    let time = 0;
    let followUntil = 0;
    let pointer = null;
    let taps = [];
    const warm = () => {
        if (drawer || !isOn)
            return;
        gl ??= source.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
        if (!gl || gl.isContextLost())
            return;
        try {
            drawer = material(createKit(gl));
            // Drivers put off the last of the work until something is drawn.
            paint([], 0);
        }
        catch (error) {
            // The layers keep their CSS look.
            console.error(error);
            drawer = null;
            isOn = false;
        }
    };
    const close = (layer) => {
        layers.delete(layer.el);
        layer.tracker.dispose();
        layer.canvas.remove();
        layer.el.removeAttribute('data-skeu-scene');
    };
    const open = (el) => {
        const target = SURFACES.find(([selector]) => el.matches(selector))[1];
        const canvas = document.createElement('canvas');
        canvas.setAttribute('aria-hidden', 'true');
        canvas.setAttribute('data-skeu-canvas', '');
        canvas.style.cssText = 'position:absolute;z-index:-1;pointer-events:none;margin:0;border:0;max-width:none;max-height:none';
        // Last, so React's own children keep their places.
        el.append(canvas);
        el.setAttribute('data-skeu-scene', 'layer');
        const layer = {
            el, canvas, tracker: createTracker(el, extraParts, target), x: 0, width: 0, height: 0, needsScan: true,
        };
        layers.set(el, layer);
        return layer;
    };
    /** Matches the canvases to the layers that show right now. */
    const sync = () => {
        const theme = root.closest('[data-astryx-theme]')?.getAttribute('data-astryx-theme');
        const showing = new Set([...document.querySelectorAll(ANY_SURFACE)].filter(el => el.getClientRects().length > 0 && el.offsetWidth > 0 &&
            el.closest('[data-astryx-theme]')?.getAttribute('data-astryx-theme') === theme));
        for (const layer of [...layers.values()])
            if (!showing.has(layer.el) || !layer.canvas.isConnected)
                close(layer);
        if (showing.size)
            warm();
        if (!drawer)
            return;
        for (const el of showing)
            if (!layers.has(el))
                open(el);
    };
    const paint = (list, dt) => {
        let x = GAP;
        let tallest = 0;
        let isSettled = true;
        const shapes = [];
        for (const layer of list) {
            const { el, tracker } = layer;
            if (layer.needsScan) {
                layer.needsScan = false;
                tracker.scan();
            }
            Object.assign(layer, { x, width: el.offsetWidth, height: el.offsetHeight });
            const measured = tracker.measure(dt);
            isSettled &&= measured.isSettled;
            for (const shape of measured.shapes) {
                shape.x += x;
                shape.y += GAP;
                shapes.push(shape);
            }
            x += layer.width + GAP * 2;
            tallest = Math.max(tallest, layer.height);
        }
        const width = Math.ceil((x + GAP) / STEP) * STEP;
        const height = Math.ceil((tallest + GAP * 2) / STEP) * STEP;
        const dpr = Math.min(devicePixelRatio, 2);
        const [w, h] = [Math.round(width * dpr), Math.round(height * dpr)];
        if (source.width !== w || source.height !== h)
            Object.assign(source, { width: w, height: h });
        const place = (at) => {
            const layer = at && layers.get(at.el);
            return layer ? { x: at.x + layer.x, y: at.y + GAP } : null;
        };
        const isMoving = drawer.draw({
            shapes, dpr, time, dt,
            view: { x: 0, y: 0, width, height },
            sceneWidth: width,
            sceneHeight: height,
            pointer: place(pointer),
            taps: taps.flatMap(tap => {
                const at = place(tap);
                return at ? [{ ...at, age: tap.age }] : [];
            }),
            ...look(),
        });
        for (const { el, canvas, tracker, x: from, width: cssWidth, height: cssHeight } of list) {
            const [cw, ch] = [Math.round(cssWidth * dpr), Math.round(cssHeight * dpr)];
            if (canvas.width !== cw || canvas.height !== ch)
                Object.assign(canvas, { width: cw, height: ch });
            const { borderRadius } = getComputedStyle(el);
            Object.assign(canvas.style, {
                left: `${el.scrollLeft - el.clientLeft}px`, top: `${el.scrollTop - el.clientTop}px`,
                width: `${cssWidth}px`, height: `${cssHeight}px`, borderRadius,
            });
            const context = canvas.getContext('2d');
            context.drawImage(source, Math.round(from * dpr), Math.round(GAP * dpr), cw, ch, 0, 0, cw, ch);
            tracker.paintRows(context, dpr);
            tracker.cover();
        }
        return isMoving || !isSettled;
    };
    const tick = (now) => {
        raf = 0;
        if (!isOn)
            return;
        sync();
        if (!drawer || !layers.size)
            return;
        const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
        last = now;
        if (!look().reducesMotion)
            time += dt;
        taps = taps.map(tap => ({ ...tap, age: tap.age + dt })).filter(tap => tap.age < 4);
        if (paint([...layers.values()], dt) || now < followUntil)
            raf = requestAnimationFrame(tick);
    };
    const follow = (ms = FOLLOW_MS) => {
        if (!isOn)
            return;
        followUntil = Math.max(followUntil, performance.now() + ms);
        if (raf)
            return;
        last = performance.now();
        raf = requestAnimationFrame(tick);
    };
    const mutations = new MutationObserver(list => {
        let isNews = false;
        for (const { target, type, attributeName, addedNodes, removedNodes } of list) {
            if (attributeName?.startsWith('data-skeu') || target.hasAttribute?.('data-skeu-canvas'))
                continue;
            const nodes = [...addedNodes, ...removedNodes];
            if (nodes.length && nodes.every(node => node instanceof Element && node.hasAttribute('data-skeu-canvas')))
                continue;
            isNews = true;
            if (type === 'attributes' && attributeName === 'style')
                continue;
            for (const layer of layers.values())
                if (layer.el.contains(target))
                    layer.needsScan = true;
        }
        if (isNews && (layers.size || document.querySelector(ANY_SURFACE)))
            follow();
    });
    const at = (event) => {
        const el = event.target.closest?.('[data-skeu-scene="layer"]');
        if (!el)
            return null;
        const box = el.getBoundingClientRect();
        return { el, x: event.clientX - box.left, y: event.clientY - box.top };
    };
    const listen = (target, names, run) => names.forEach(name => target.addEventListener(name, run, { signal, passive: true, capture: true }));
    // A popover opens with no change to the document, only this.
    listen(document, ['beforetoggle', 'toggle'], () => follow());
    listen(window, ['resize', 'scroll', 'pointerup', 'pointercancel', 'keydown', 'keyup', 'focusin', 'focusout',
        'transitionrun', 'transitionend', 'animationstart', 'input', 'change'], () => layers.size && follow());
    listen(window, ['pointermove'], event => {
        if (!layers.size || event.pointerType !== 'mouse')
            return;
        pointer = at(event);
        if (pointer)
            follow(120);
    });
    listen(window, ['pointerdown'], event => {
        const tap = layers.size ? at(event) : null;
        if (!tap)
            return;
        taps = [...taps.slice(-3), { ...tap, age: 0 }];
        follow();
    });
    listen(source, ['webglcontextrestored'], () => {
        drawer = null;
        follow();
    });
    source.addEventListener('webglcontextlost', event => {
        event.preventDefault();
        drawer = null;
        [...layers.values()].forEach(close);
    }, { signal });
    const whenIdle = globalThis.requestIdleCallback ?? ((run) => window.setTimeout(run, 600));
    const cancelIdle = globalThis.cancelIdleCallback ?? clearTimeout;
    const stop = () => {
        isOn = false;
        cancelAnimationFrame(raf);
        raf = 0;
        cancelIdle(idle);
        mutations.disconnect();
        [...layers.values()].forEach(close);
    };
    return {
        start() {
            if (isOn)
                return;
            isOn = true;
            mutations.observe(document.body, { subtree: true, childList: true, attributes: true });
            idle = whenIdle(warm, { timeout: 3000 });
            follow();
        },
        stop,
        recolor() {
            for (const layer of layers.values()) {
                layer.tracker.repaint();
                layer.needsScan = true;
            }
            if (layers.size)
                follow();
        },
        dispose() {
            abort.abort();
            stop();
            drawer?.dispose?.();
            drawer = null;
            gl?.getExtension('WEBGL_lose_context')?.loseContext();
        },
    };
}

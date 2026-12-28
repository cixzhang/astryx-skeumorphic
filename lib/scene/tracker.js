import { BOX, BOXES_CSS, createBoxes, readRoom } from './boxes.js';
/** Marks an element whose own paint is hidden because the canvas draws it. */
export const LIT = 'data-_skeu-lit';
/** The mark on a dialog, menu or toast itself, which keeps its CSS shadow. */
export const LAYER = 'layer';
/** The mark on a list row whose tint is painted on the canvas, under its tick box. */
const ROW = 'row';
/** An app's own part, which it may have painted itself. */
const OWN = `:is([data-skeu-shape],[${BOX}])`;
/**
 * The scene's own marks start with `data-_skeu-`, and nobody else is to use
 * them. What an app may write starts with `data-skeu-`, and is news when it changes.
 */
export const isNews = (name) => !name?.startsWith('data-_skeu-');
/** Holds an element's transitions off while it is read or marked. */
export const READING = 'data-_skeu-reading';
/** Rows that tint themselves and may hold a drawn tick. */
const ROWS = '[role="option"],[role^="menuitem"]';
const MARKS = '.astryx-checkbox-indicator,.astryx-radio-indicator';
/** Which Astryx parts every scene draws. Anything else keeps its CSS look. */
const PARTS = [
    // An app's own parts, by what it says they are.
    [`:is([data-skeu-shape="card"],[${BOX}="card"])`, 'card', 'sheet'],
    [`:is([data-skeu-shape="inset"],[${BOX}="inset"])`, 'card', 'well'],
    ['[data-skeu-shape="button"]', 'button', 'key'],
    ['.astryx-card[data-variant="muted"]', 'card', 'well'],
    ['.astryx-card:not([data-variant="transparent"],[data-variant="muted"])', 'card', 'sheet'],
    ['.astryx-banner', 'banner', 'sheet'],
    ['.astryx-button:not([data-variant="ghost"])', 'button', 'key'],
    ['.astryx-pagination-item[data-selected]', 'pagination-item', 'key'],
    ['.astryx-toggle-button', 'toggle-button', 'key'],
    ['.astryx-kbd-key', 'kbd-key', 'key'],
    // Core marks the box of every field, so one it adds later is drawn as well. It
    // also marks a description that passes its click on, which has no entry in it.
    ['[data-astryx-field-frame]:has(input,textarea,button,[contenteditable])', 'field', 'well'],
    // These open a list and are buttons, so Core does not mark them.
    [':is(.astryx-selector,.astryx-multi-selector,.astryx-complex-selector)[data-variant="input"]', 'field', 'well'],
    ['.astryx-input-group-text', 'field', 'well'],
    ['.astryx-code-block', 'code-block', 'well'],
    ['.astryx-segmented-control', 'segmented-control', 'well'],
    ['.astryx-segmented-control-item[data-selected]', 'segmented-control-item', 'key'],
    ['.astryx-checkbox-indicator', 'checkbox-indicator', 'well'],
    ['.astryx-radio-indicator', 'radio-indicator', 'well'],
    ['.astryx-switch', 'switch', 'well'],
    ['.astryx-switch-thumb', 'switch-thumb', 'knob'],
    ['.astryx-slider-track', 'slider-track', 'well'],
    // The filled length has no theme target of its own: it is the painted box
    // inside the track's next sibling.
    ['.astryx-slider-track + div > div > div', 'slider-fill', 'fill'],
    ['.astryx-slider-thumb', 'slider-thumb', 'knob'],
    ['.astryx-progress-bar-track', 'progress-bar-track', 'well'],
    ['.astryx-progress-bar-fill', 'progress-bar-fill', 'fill'],
];
/**
 * Hides a part's own paint and nothing else: text, focus outlines and layout
 * stay as the theme made them. `column-rule-color` draws nothing here; it
 * carries the part's colour out of the theme, already resolved for the mode.
 */
/** How long one round of a loading button takes. */
const BUSY_SECONDS = 2.4;
/**
 * For a look whose material shows by itself that a button is loading, with
 * `busy` and `rounds` or `simmer()` in a shader. The words stay, and the
 * spinner that would lie over them goes. Undrawn buttons keep the spinner.
 */
export const BUSY_CSS = `
[${LIT}=key].astryx-button[aria-busy="true"] > :has(> .astryx-spinner) { visibility: hidden !important; }
[${LIT}=key].astryx-button[aria-busy="true"] > [aria-hidden="true"]:not(:has(> .astryx-spinner)) { color: inherit !important; opacity: 1 !important; animation: none !important; }
`;
/**
 * Add this to a look's extra parts to draw messages, as the sheet `field-status`.
 * One attached to its field is listed before it, so it lies under it.
 */
export const MESSAGE_PART = ['.astryx-field-status', 'field-status', 'sheet'];
/** What a field or its message says is wrong or right, if anything. Fields in a group share the group's. */
export function statusOf({ el }) {
    const host = el.closest('.astryx-field-status,.astryx-input-group[data-status]') ?? el;
    const status = host.dataset.status ?? (host.matches('.astryx-field-status') ? host.dataset.type : undefined);
    return status === 'error' || status === 'warning' || status === 'success' ? status : null;
}
function materialOf(el) {
    if (!el.matches(OWN))
        return el.matches('.astryx-button[data-variant="primary"]') ? 'accent' : 'neutral';
    const material = el.dataset.skeuMaterial;
    return material === 'accent' || material === 'light' ? material : 'neutral';
}
const IS_ON = '[data-checked],[data-selected]:not([data-selected="false"]),[aria-pressed="true"]';
/** How an app says that a part of its own is on. */
const IS_OWN_ON = `:is([aria-pressed="true"],[aria-checked="true"],[aria-selected="true"],[aria-current]:not([aria-current="false"]))${OWN}`;
const hasHue = ([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b) > 0.12;
/** Wells that hold controls. What has focus inside one shows its own ring, so the well shows none. */
const HOLDER = ':is(.astryx-code-block, .astryx-card, .astryx-segmented-control, .astryx-switch, .astryx-slider-track)';
export const LIT_CSS = `
${BOXES_CSS}[${LIT}] {
  background-color: transparent !important;
  background-image: none !important;
}
/* A drop zone keeps its dashes. A field with a status needs no coloured edge: its icon and message say so. */
[${LIT}]:not(.astryx-file-input[data-mode='dropzone'], [${LIT}=${LAYER}], [${LIT}=${ROW}]) { border-color: transparent !important; }
[${LIT}]:not(:focus-within:not(${HOLDER}), [${LIT}=${LAYER}], [${LIT}=${ROW}]), [${LIT}=key], [${LIT}=knob], [${LIT}=sheet] { box-shadow: none !important; }
[${LIT}=well]:focus-within:not(${HOLDER}) { box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-accent), transparent 45%) !important; }
[${LIT}=key], [${LIT}=knob] { column-rule-color: var(--skeu-face, var(--skeu-key)) !important; }
[${LIT}=sheet]${OWN} { column-rule-color: var(--color-background-card) !important; }
[${LIT}]${OWN}:is([data-skeu-material="accent"], [data-skeu-material="light"]) { column-rule-color: var(--skeu-accent-face, var(--color-accent)) !important; }
[${LIT}=well] { column-rule-color: var(--skeu-well) !important; }
[${LIT}=well][data-checked] { column-rule-color: var(--color-accent) !important; }
[${LIT}].astryx-segmented-control::before, [${LIT}].astryx-segmented-control::after {
  background: none !important;
  border-color: transparent !important;
  box-shadow: none !important;
  backdrop-filter: none !important;
}
/* Under a finger Core fades a switch's fill, press and lift on layers of their
   own. They are above the canvas, so they would cover the drawn knob. */
[${LIT}]:is(.astryx-switch, .astryx-switch-thumb)::before, [${LIT}]:is(.astryx-switch, .astryx-switch-thumb)::after {
  background: none !important;
  box-shadow: none !important;
}
/* Core tints a whole card under a finger, over the keys on it. The drawn card moves instead. */
[${LIT}]:is(.astryx-selectable-card, .astryx-clickable-card)::after { background: none !important; }
/* Colours change at once. What moves keeps moving: a sheet may be on its way in. */
[${READING}] { transition-property: transform, translate, scale, rotate, opacity, width, height, display, overlay !important; }
[data-_skeu-scene=${LAYER}] { isolation: isolate; }
[data-_skeu-region] { position: relative; }
/* A sheet's body, and a head and foot in it, repeat the sheet's own colour over what is drawn on it. */
.astryx-bottom-sheet[data-_skeu-scene=${LAYER}] > div:not(.astryx-bottom-sheet-handle),
.astryx-bottom-sheet[data-_skeu-scene=${LAYER}] > div > div > div > div:is(:first-child, :last-child) { background-color: transparent; }
`;
const CANVAS = { context: null, seen: new Map() };
/** Any CSS colour as numbers. The canvas is the only parser that knows them all. */
export function parseColor(text) {
    const known = CANVAS.seen.get(text);
    if (known)
        return known;
    CANVAS.context ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 })
        .getContext('2d', { willReadFrequently: true });
    CANVAS.context.clearRect(0, 0, 1, 1);
    CANVAS.context.fillStyle = text;
    CANVAS.context.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = CANVAS.context.getImageData(0, 0, 1, 1).data;
    const color = [r / 255, g / 255, b / 255, a / 255];
    if (CANVAS.seen.size > 500)
        CANVAS.seen.clear();
    CANVAS.seen.set(text, color);
    return color;
}
/** The colour an uncovered part shows, with a banner's status ink laid over it. */
function readPaint(el) {
    const { backgroundColor, backgroundImage } = getComputedStyle(el);
    const base = parseColor(backgroundColor);
    const ink = el.matches('.astryx-banner') && backgroundImage.match(/^linear-gradient\((#\w+|[\w-]+\([^()]*\))/)?.[1];
    if (!ink)
        return base;
    const [r, g, b, a] = parseColor(ink);
    const over = (top, under) => top * a + under * (1 - a);
    return [over(r, base[0]), over(g, base[1]), over(b, base[2]), Math.max(a, base[3])];
}
/**
 * Hides the paint of these parts at once. Themes ease colours, and without
 * this the CSS look would fade out over the drawing.
 */
function hide(parts) {
    for (const [el, kind] of parts) {
        el.setAttribute(READING, '');
        el.setAttribute(LIT, kind);
    }
    // Reading a style applies the change while transitions are still off.
    for (const [el] of parts)
        void getComputedStyle(el).backgroundColor;
    for (const [el] of parts)
        el.removeAttribute(READING);
}
/**
 * While its selection moves, a segmented control hides the selected segment
 * and shows a copy, its `::before`, that slides or follows the finger. This is
 * where that copy is now, in client pixels, or null when it is at rest.
 */
function readLens(control) {
    // Core sets this inline for as long as the copy is out. Cheap to ask first.
    if (control.style.getPropertyValue('--_segmented-lens-visibility') !== 'visible')
        return null;
    const style = getComputedStyle(control, '::before');
    const [left, top, width, height] = [style.left, style.top, style.width, style.height].map(parseFloat);
    if (!(width > 0 && height > 0))
        return null;
    const pair = (value, rest) => {
        const [a, b] = value === 'none' ? [rest, rest] : value.split(' ').map(parseFloat);
        return [a, b ?? (rest ? a : 0)];
    };
    const [dx, dy] = pair(style.translate, 0);
    const [sx, sy] = pair(style.scale, 1);
    const outer = control.getBoundingClientRect();
    // An ancestor may be scaled, as a pressed card is.
    const k = control.offsetWidth ? outer.width / control.offsetWidth : 1;
    const x = control.clientLeft + left + dx + (width * (1 - sx)) / 2;
    const y = control.clientTop + top + dy + (height * (1 - sy)) / 2;
    return {
        box: new DOMRect(outer.left + x * k, outer.top + y * k, width * sx * k, height * sy * k),
        opacity: Number(style.opacity),
    };
}
/**
 * The scene's box as if it had not been scrolled: `root` may be the page's own
 * scroller, and the canvas then moves with what is inside it.
 */
export function readScene(root) {
    const box = root.getBoundingClientRect();
    return new DOMRect(box.left - root.scrollLeft, box.top - root.scrollTop, box.width, box.height);
}
/**
 * How far an element has scrolled, and how much it holds, without its canvas.
 * A canvas that reached past the rest would itself give the element more room to
 * scroll, and more again at every bounce. So every canvas in a scroller is sized
 * from this, and never from `scrollLeft` or `scrollHeight`.
 */
export function readScrolled(el, canvas) {
    const box = el.getBoundingClientRect();
    const { direction, paddingLeft, paddingRight, paddingBottom } = getComputedStyle(el);
    const isRtl = direction === 'rtl';
    const [left, top] = [box.left + el.clientLeft - el.scrollLeft, box.top + el.clientTop - el.scrollTop];
    let [across, down] = [0, 0];
    for (const child of el.children) {
        if (child === canvas)
            continue;
        const each = child.getBoundingClientRect();
        if (!each.width && !each.height)
            continue;
        // What it holds may run out of it.
        const runsOut = getComputedStyle(child).overflow === 'visible';
        const [width, height] = [Math.max(each.width, runsOut ? child.scrollWidth : 0), Math.max(each.height, runsOut ? child.scrollHeight : 0)];
        across = Math.max(across, isRtl ? left + el.clientWidth - each.right + width + parseFloat(paddingLeft) : each.left - left + width + parseFloat(paddingRight));
        down = Math.max(down, each.top - top + height + parseFloat(paddingBottom));
    }
    const most = [Math.floor(Math.max(0, across - el.clientWidth)), Math.floor(Math.max(0, down - el.clientHeight))];
    const hold = (at, from, to) => {
        const held = Math.min(to, Math.max(from, at));
        return { at: held, before: held - from, after: to - held };
    };
    return { x: isRtl ? hold(el.scrollLeft, -most[0], 0) : hold(el.scrollLeft, 0, most[0]), y: hold(el.scrollTop, 0, most[1]) };
}
/** Eased approach that does not depend on the frame rate. */
const ease = (from, to, dt, seconds) => {
    const next = from + (to - from) * (1 - Math.exp(-dt / seconds));
    return Math.abs(next - to) < 0.002 ? to : next;
};
/** A press answers the finger, and a switch's slot keeps up with its knob. */
const isQuick = (state, { target }) => state === 'press' || (state === 'on' && target === 'switch');
/** Never used twice, as a layer's shapes are drawn beside another's. */
let nextId = 1;
/** Whether a sticky element has anything to stick to: what holds it may not scroll at all. */
export const canStick = (el) => {
    for (let up = el.parentElement; up; up = up.parentElement) {
        if (!/auto|scroll|hidden/.test(getComputedStyle(up).overflow))
            continue;
        return up.scrollHeight > up.clientHeight + 1 || up.scrollWidth > up.clientWidth + 1;
    }
    return true;
};
/**
 * Follows the real components inside `root` and reports them as shapes.
 * `extraParts` are drawn as well as the usual ones. With `surface`, `root` is a
 * dialog, menu or toast, and is itself the first shape, a sheet of that name.
 */
export function createTracker(root, { extraParts = [], givesLight = false } = {}, surface) {
    const parts = [...extraParts, ...PARTS];
    const any = parts.map(([selector]) => selector).join(',');
    const boxes = createBoxes(root);
    const tracked = new Map();
    let hasDrawn = false;
    /** The name of the theme `root` is in. */
    let theme;
    let order = [];
    let rows = [];
    /** What to mark an element with, to hide the paint the canvas stands in for. */
    const markOf = ({ el, kind }) => (el === root ? LAYER : kind);
    /**
     * The canvas is behind everything, scrolls with the page and is not clipped.
     * A part keeps its CSS look if that would show: inside an overlay, a sticky
     * bar, an inner scroller, or on top of something that paints its own back.
     */
    const regions = new Set();
    const reachable = (el, memo, tint = 0.02) => {
        const parent = el.parentElement;
        if (!parent || parent === root)
            return parent === root;
        let ok = memo.get(parent);
        if (ok === undefined) {
            const style = getComputedStyle(parent);
            const isScroller = /auto|scroll/.test(style.overflowX + style.overflowY) &&
                (parent.scrollHeight > parent.clientHeight + 1 || parent.scrollWidth > parent.clientWidth + 1);
            const isOverlay = parent.matches('dialog,[popover],[data-astryx-layer-root]') || style.position === 'fixed' || (style.position === 'sticky' && canStick(parent));
            const isPainted = !parent.matches(any) &&
                // Drawn after these, on a pass of its own, so it would cover them.
                (parent.matches('[data-_skeu-mark=area]') ||
                    // The layer paints these itself, round the tick box.
                    (!(surface && parent.matches(ROWS) && style.backgroundImage === 'none') &&
                        // At most a rule under the title, clear of what is in it.
                        ((style.backgroundImage !== 'none' && !parent.matches('.astryx-code-block-header')) || parseColor(style.backgroundColor)[3] > tint)));
            // A theme nested in this one is made of something else.
            const isForeign = parent.hasAttribute('data-astryx-theme') && parent.getAttribute('data-astryx-theme') !== theme;
            // What another canvas draws is left to it.
            const isScene = parent.hasAttribute('data-_skeu-scene');
            ok = !isForeign && !isOverlay && !isPainted && (!isScene || isScroller) && reachable(parent, memo, tint);
            // What is inside a scroller moves on its own, so that gets a canvas to itself.
            if (ok && isScroller) {
                if (!parent.closest(any) || parent.closest(any).contains(root))
                    regions.add(parent);
                ok = false;
            }
            memo.set(parent, ok);
        }
        return ok;
    };
    const release = (el) => {
        tracked.delete(el);
        el.removeAttribute(LIT);
    };
    /** Re-lists the parts. Call it when elements or their classes change. */
    const scan = () => {
        theme = root.closest('[data-astryx-theme]')?.getAttribute('data-astryx-theme');
        regions.clear();
        boxes.scan();
        const memo = new Map();
        const found = new Set();
        const fresh = [];
        order = [];
        const inside = [...root.querySelectorAll(any)];
        for (const el of surface ? [root, ...inside] : inside) {
            const part = el === root ? ['', surface, 'sheet'] : parts.find(([selector]) => el.matches(selector));
            if (!part || (el !== root && (el.dataset._skeuScene === 'layer' || !reachable(el, memo))))
                continue;
            const [, target, kind] = part;
            let shape = tracked.get(el);
            if (shape && shape.kind !== kind)
                shape = undefined;
            shape ??= {
                id: nextId++, el, kind, target, material: 'neutral', power: 1, room: Infinity, roomFor: '', parent: null,
                x: 0, y: 0, place: [0, 0], width: 0, height: 0, radii: [0, 0, 0, 0], color: [0, 0, 0, 0],
                press: 0, hover: 0, focus: 0, on: -1, opacity: 1, isDisabled: false, busy: 0, rounds: 0, busySince: 0,
                paintedFor: '', painted: null,
            };
            // Whether it is lit may hang on its colour, which is read when it is measured.
            if (!el.matches(OWN))
                Object.assign(shape, { material: materialOf(el) });
            shape.roomFor = '';
            let up = el.parentElement;
            while (up && up !== root && !found.has(up))
                up = up.parentElement;
            if (el === root)
                up = null;
            shape.parent = (up && tracked.get(up)) ?? null;
            found.add(el);
            tracked.set(el, shape);
            // Once the canvas is up, a new part goes straight to it. Its own paint
            // must not show for a frame, nor be copied by a moving selection.
            if (hasDrawn && kind !== 'sheet' && kind !== 'fill' && el.getAttribute(LIT) !== kind)
                fresh.push([el, kind]);
            order.push(shape);
        }
        hide(fresh);
        for (const el of [...tracked.keys()])
            if (!found.has(el))
                release(el);
        for (const message of order.filter(({ el, target }) => target === 'field-status' && el.dataset.variant === 'attached')) {
            const field = order.find(({ el, kind }) => kind === 'well' && message.el.parentElement.contains(el));
            if (!field)
                continue;
            order.splice(order.indexOf(message), 1);
            order.splice(order.indexOf(field), 0, message);
        }
        if (!surface)
            return;
        const wanted = [...new Set(order.filter(({ el }) => el.matches(MARKS)).map(({ el }) => el.closest(ROWS)))]
            .filter(row => row !== null);
        for (const row of rows)
            if (!wanted.includes(row))
                row.removeAttribute(LIT);
        rows = wanted;
    };
    /**
     * Forgets painted colours, for a change of theme or mode. The page changes at
     * once then, so states start afresh too: one still easing would show a colour
     * of the old mode in the new one.
     */
    const repaint = () => tracked.forEach(shape => Object.assign(shape, { painted: null, on: -1 }));
    /** Measures every shape. Reads only, bar a colour that has to be uncovered. */
    const measure = (dt, reducesMotion) => {
        const origin = readScene(root);
        // A layer may grow or shrink as it opens. Measure it as if it did not.
        const zoom = surface && root.offsetWidth ? root.getBoundingClientRect().width / root.offsetWidth || 1 : 1;
        let isSettled = true;
        for (const shape of order) {
            const { el, kind } = shape;
            // A theme gives a key its colour in `--skeu-face`. An app paints its own key itself.
            const isOwn = kind !== 'well' && el.matches(OWN);
            const paintedFor = isOwn ? [el.className, el.matches(IS_OWN_ON), el.dataset.skeuMaterial, el.style.cssText].join() : el.className;
            if ((kind === 'sheet' || kind === 'fill' || isOwn) && (!shape.painted || shape.paintedFor !== paintedFor)) {
                el.setAttribute(READING, '');
                el.removeAttribute(LIT);
                shape.painted = readPaint(el);
                hide([[el, markOf(shape)]]);
                // One that names a plain or accent material, or has no paint of its own, is in the theme's colour.
                if (isOwn && (/^(neutral|accent)$/.test(el.dataset.skeuMaterial ?? '') || shape.painted[3] < 0.02))
                    shape.painted = parseColor(getComputedStyle(el).columnRuleColor);
                // One that is on, in a colour, lights up where that is what the look does, unless its material is named.
                if (isOwn)
                    Object.assign(shape, { material: givesLight && kind === 'key' && !el.dataset.skeuMaterial && el.matches(IS_OWN_ON) && hasHue(shape.painted) ? 'light' : materialOf(el) });
                if (isOwn)
                    shape.power = Math.max(0, parseFloat(getComputedStyle(el).getPropertyValue('--skeu-light')) || 1);
            }
            shape.paintedFor = paintedFor;
            let box = el.getBoundingClientRect();
            const style = getComputedStyle(el);
            const lens = shape.target === 'segmented-control-item' && shape.parent ? readLens(shape.parent.el) : null;
            if (lens) {
                box = lens.box;
                isSettled = false;
            }
            if (kind === 'fill') {
                // A fill is full length and slides along under its parent's clip.
                const clip = el.parentElement.getBoundingClientRect();
                const [left, right] = [Math.max(box.left, clip.left), Math.min(box.right, clip.right)];
                const [top, bottom] = [Math.max(box.top, clip.top), Math.min(box.bottom, clip.bottom)];
                box = new DOMRect(left, top, Math.max(0, right - left), Math.max(0, bottom - top));
            }
            if (el === root)
                box = new DOMRect(origin.left, origin.top, box.width, box.height);
            shape.place = [origin.left, origin.top];
            shape.x = (box.left - origin.left) / zoom;
            shape.y = (box.top - origin.top) / zoom;
            shape.width = box.width / zoom;
            shape.height = box.height / zoom;
            if (shape.target === 'card' && kind === 'sheet') {
                const size = `${el.offsetWidth} ${el.offsetHeight}`;
                if (shape.roomFor !== size)
                    Object.assign(shape, { room: readRoom(el), roomFor: size });
            }
            const grown = kind !== 'fill' && el.offsetWidth ? shape.width / el.offsetWidth : 1;
            const limit = Math.min(shape.width, shape.height) / 2;
            shape.radii = [
                style.borderTopLeftRadius, style.borderTopRightRadius,
                style.borderBottomRightRadius, style.borderBottomLeftRadius,
            ].map(radius => Math.min(limit, radius.includes('%') ? (parseFloat(radius) / 100) * shape.width : parseFloat(radius) * grown));
            // The attribute that exposes these two goes on after the first measure.
            const isExposed = el.getAttribute(LIT) === kind;
            shape.color = shape.painted ?? parseColor(isExposed ? style.columnRuleColor : style.backgroundColor);
            // A layer fades as a whole, canvas and all.
            shape.opacity = el === root ? 1 : Number(style.opacity) * (lens?.opacity ?? 1);
            const isBlocked = el.matches(':disabled,[aria-disabled="true"]') ||
                el.closest('.astryx-slider')?.querySelector('[aria-disabled="true"]') != null;
            const isBusy = shape.target === 'button' && el.matches('[aria-busy="true"]');
            shape.isDisabled = isBlocked && !isBusy;
            // By the clock, not by frames: a slow machine shows fewer steps of the same round.
            if (isBusy && !shape.busy)
                shape.busySince = performance.now();
            if (isBusy || shape.busy)
                shape.rounds = reducesMotion ? 0.5 : (performance.now() - shape.busySince) / 1000 / BUSY_SECONDS;
            shape.busy = reducesMotion ? Number(isBusy) : ease(shape.busy, Number(isBusy), dt, 0.18);
            if (shape.busy && !reducesMotion)
                isSettled = false;
            const isOn = el.matches(`${IS_ON},${IS_OWN_ON}`);
            const isDown = !isBlocked && (el.matches(':active') || el.getAttribute('aria-pressed') === 'true');
            const goals = {
                press: Number(isDown),
                hover: Number(!isBlocked && el.matches(':hover')),
                focus: Number(el.matches(kind === 'well' && el.matches(HOLDER) ? ':focus-visible' : ':focus-visible,:focus-within')),
                on: Number(isOn),
            };
            // First sight: start where it is, with nothing to animate.
            const isNew = shape.on < 0;
            for (const [name, goal] of Object.entries(goals)) {
                shape[name] = isNew ? goal : ease(shape[name], goal, dt, isQuick(name, shape) ? 0.035 : 0.08);
                if (shape[name] !== goal)
                    isSettled = false;
            }
        }
        return {
            shapes: order.filter(shape => shape.width > 0 && shape.height > 0),
            isSettled,
        };
    };
    /** Hides the CSS paint of everything drawn. Call it after the first draw. */
    const cover = () => {
        hasDrawn = true;
        hide(order.filter(shape => shape.el.getAttribute(LIT) !== markOf(shape)).map(shape => [shape.el, markOf(shape)]));
    };
    /**
     * Lays the tint of each row that holds a tick box on a layer's canvas, all
     * round the box. In CSS it would lie over the drawn box.
     */
    const paintRows = (context, dpr) => {
        if (!rows.length)
            return;
        const origin = root.getBoundingClientRect();
        const zoom = root.offsetWidth ? origin.width / root.offsetWidth || 1 : 1;
        // Rows change tint on hover, so ask each time.
        for (const row of rows) {
            row.setAttribute(READING, '');
            row.removeAttribute(LIT);
        }
        const tints = rows.map(row => getComputedStyle(row).backgroundColor);
        hide(rows.map(row => [row, ROW]));
        context.save();
        context.scale(dpr / zoom, dpr / zoom);
        context.translate(-origin.left, -origin.top);
        rows.forEach((row, i) => {
            if (parseColor(tints[i])[3] < 0.004)
                return;
            const path = new Path2D();
            for (const el of [row, ...row.querySelectorAll(`:is(${MARKS})[${LIT}]`)]) {
                const box = el.getBoundingClientRect();
                path.roundRect(box.x, box.y, box.width, box.height, Math.min(box.height / 2, (parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0) * zoom));
            }
            context.fillStyle = tints[i];
            context.fill(path, 'evenodd');
        });
        context.restore();
    };
    const dispose = () => {
        hasDrawn = false;
        rows.forEach(row => row.removeAttribute(LIT));
        rows = [];
        [...tracked.keys()].forEach(release);
        boxes.dispose();
        order = [];
    };
    return {
        scan, repaint, measure, cover, paintRows, dispose,
        /** A selector for every part this draws. */
        parts: any,
        /** Whether the canvas shows where `el` is, or nearly: `tint` is the most that may lie over it. */
        reaches: reachable,
        /** Scrollers with something to draw in them, straight on the ground. */
        regions: regions,
        /** The shape of an element that is drawn. */
        shapeOf: (el) => tracked.get(el),
    };
}

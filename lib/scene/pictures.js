import { HOLDS, isAstryx, liesOver } from './boxes.js';
import { boxCorners, distances, outline } from './outlines.js';
import { canStick, parseColor, readScene } from './tracker.js';
/** On a shape that the canvas stands in for. It can still be pointed at. */
export const DRAWN = 'data-_skeu-mark';
export const PICTURES_CSS = `[${DRAWN}] { transition: none !important; }
[${DRAWN}=''] { opacity: 0 !important; }
[${DRAWN}=area] { background-color: transparent !important; }
[${DRAWN}=ask] {
  column-rule-color: var(--color-accent) !important;
  outline-color: var(--color-success) !important;
  text-decoration-color: var(--color-warning) !important;
  text-emphasis-color: var(--color-error) !important;
  caret-color: var(--color-background-surface) !important;
  -webkit-text-stroke-color: var(--color-background-popover) !important;
}
`;
/** Smaller drawings are icons, or marks beside a word. */
const LEAST = { width: 60, height: 24 };
/** Past this it is a map or a code to scan, not a picture made of a few pieces. */
const MOST = 400;
/** A flat area with square corners is a part of the page's layout past this, and a tile or a bar below it. */
const TILE = 72;
/** How much of a hue an area needs. Without one it is paper, whatever it is made of. */
const HUE = 0.045;
/** How far past its edge a piece may throw light or shade. */
const REACH = 16;
/** Half as wide as a point on a line is, in a chart. */
const POINT = 9;
/** About how many texels one outline gets, for an area and for a line, which needs more. */
const TEXELS = { area: 260_000, line: 480_000 };
/** The most pixels one may cover: no screen shows more at once. */
const LARGEST = 3_000_000;
/** Milliseconds a frame may spend on new outlines. */
const BUDGET = 12;
/** How far out of the window a drawing is made ready. */
const NEAR = 400;
/** A drawing that keeps changing shape is left to the browser until it has been still this long. */
const STILL = 400;
/** Shared by all scenes. */
const rasters = new Map();
/** Goes up when some are let go, so that every scene looks for its own again. */
let era = 0;
/** The most to keep, in bytes. */
const KEPT = 64e6;
function tidy(inUse) {
    let size = 0;
    for (const { data } of rasters.values())
        size += data.byteLength;
    if (size < KEPT)
        return;
    for (const key of rasters.keys())
        if (!inUse.has(key))
            rasters.delete(key);
    era++;
}
let sketch = null;
const hue = ([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b);
const overlaps = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
export const meet = ([ax, ay, aw, ah], [bx, by, bw, bh]) => {
    const [x, y] = [Math.max(ax, bx), Math.max(ay, by)];
    return [x, y, Math.max(0, Math.min(ax + aw, bx + bw) - x), Math.max(0, Math.min(ay + ah, by + bh) - y)];
};
/** What a chart lays over its plot to follow the pointer. An illustration has none, and does not answer to one. */
export const plotOf = (svg) => [...svg.querySelectorAll('rect[fill=transparent]')].find(el => {
    const { width, height } = el.getBoundingClientRect();
    return width >= 60 && height >= 24;
});
/** No corner is rounder than half of the box. */
const cornersOf = (style, width, height) => [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius]
    .map(r => Math.min(width / 2, height / 2, (parseFloat(r) || 0) * (r.includes('%') ? Math.min(width, height) / 100 : 1)));
const isSame = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 0.006);
/** The one plain rectangle a group is clipped to, as charts clip what they plot. */
function clipRect(el, clipPath) {
    const id = clipPath.match(/^url\("?#(.+?)"?\)$/)?.[1];
    const held = id ? el.ownerDocument.getElementById(id) : null;
    return held?.tagName === 'clipPath' && held.children.length === 1 && held.getAttribute('clipPathUnits') !== 'objectBoundingBox' && held.firstElementChild instanceof SVGRectElement
        ? held.firstElementChild
        : null;
}
function pathOf(el, { x, y, width, height }, rx) {
    // These may have their size from CSS, which their attributes do not tell.
    if (el.tagName === 'rect') {
        const path = new Path2D();
        path.roundRect(x, y, width, height, rx);
        return path;
    }
    if (el.tagName === 'circle' || el.tagName === 'ellipse') {
        const path = new Path2D();
        path.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, 2 * Math.PI);
        return path;
    }
    return outline(el);
}
/**
 * Follows the drawings in a scene: charts, illustrations and bars. Each shape in
 * one is drawn as a piece of the theme's material, in its own colour. What the
 * canvas cannot draw stays as it is. As that lies above the canvas, so does
 * whatever is laid over it.
 */
export function createPictureTracker(root, tracker) {
    let pictures = new Map();
    let areas = [];
    let signals = [];
    /** What the theme lays things on. One may be tinted, but says nothing by it. */
    let surfaces = [];
    let signalsFor = '';
    let drawn = new Map();
    let next = new Map();
    let seen = '';
    /** Lets these show themselves again, at once. */
    const release = (els) => {
        const list = [...els];
        for (const el of list)
            el.setAttribute(DRAWN, 'read');
        for (const el of list)
            void getComputedStyle(el).opacity;
        for (const el of list)
            el.removeAttribute(DRAWN);
    };
    const readParts = (svg) => {
        const parts = [];
        /** What the browser goes on painting, which will be on top of the canvas. */
        const above = [];
        let [count, hasSolid, hasHue] = [0, false, false];
        const look = (parent, opacity, clips, canDraw) => {
            for (const el of parent.children) {
                if (!(el instanceof SVGElement) || /^(defs|title|desc|style|metadata|clipPath|mask|linearGradient|radialGradient|pattern|filter|marker|symbol|script)$/.test(el.tagName))
                    continue;
                const style = getComputedStyle(el);
                const faded = opacity * Number(style.opacity);
                if (style.display === 'none' || faded < 0.02)
                    continue;
                const rect = style.clipPath === 'none' ? null : clipRect(el, style.clipPath);
                const isPlain = canDraw && (style.clipPath === 'none' || rect) && (!style.maskImage || style.maskImage === 'none') && !el.hasAttribute('mask') && style.filter === 'none' && style.mixBlendMode === 'normal';
                const inside = rect ? [...clips, { rect, host: el }] : clips;
                if (el.tagName === 'g' || el.tagName === 'a') {
                    look(el, faded, inside, Boolean(isPlain));
                    continue;
                }
                if (style.visibility !== 'visible')
                    continue;
                const box = el.getBoundingClientRect();
                if (!box.width && !box.height)
                    continue;
                const isShape = /^(path|polyline|polygon|line|rect|circle|ellipse)$/.test(el.tagName);
                const [fill, line] = [style.fill, style.stroke];
                const [fills, lines] = [
                    isShape && el.tagName !== 'line' && fill !== 'none' ? (fill.includes('url(') ? 1 : parseColor(fill)[3] * parseFloat(style.fillOpacity)) : 0,
                    isShape && line !== 'none' && parseFloat(style.strokeWidth) > 0 ? (line.includes('url(') ? 1 : parseColor(line)[3] * parseFloat(style.strokeOpacity)) : 0,
                ];
                if (isShape && Math.max(fills, lines) < 0.02)
                    continue;
                const isPainted = isShape && ((fills > 0.02 && fill.includes('url(')) || (lines > 0.02 && line.includes('url(')) || el.hasAttribute('marker-start') || el.hasAttribute('marker-end'));
                if (!isShape || isPainted || !isPlain || above.some(each => overlaps(each, box))) {
                    // A wash of colour hides nothing that is under it.
                    const isWash = isPainted && el.closest('svg') === svg && !lines && isFaint(svg, fill, faded * parseFloat(style.fillOpacity));
                    if (!isWash)
                        above.push(box);
                    continue;
                }
                count++;
                const isLine = lines > 0.02;
                if ((fills * faded > 0.5 && Math.min(box.width, box.height) >= 3) || (isLine && lines * faded > 0.5 && parseFloat(style.strokeWidth) >= 1.25 && style.strokeDasharray === 'none'))
                    hasSolid = true;
                hasHue ||= (fills > 0.02 && hue(parseColor(fill)) > 0.08) || (isLine && hue(parseColor(line)) > 0.08);
                parts.push({ el: el, opacity: faded, hasFill: fills > 0.02, hasLine: isLine, clips: inside });
            }
        };
        look(svg, 1, [], true);
        // Many small pieces with no colour at all are a code to scan.
        return hasSolid && count <= MOST && (hasHue || count < 60) ? parts : [];
    };
    /** The theme's colours that say something, as this scene has them. */
    const readSignals = () => {
        const key = `${root.closest('[data-astryx-theme]')?.getAttribute('data-astryx-theme')} ${getComputedStyle(root).colorScheme}`;
        if (key === signalsFor)
            return;
        signalsFor = key;
        const mark = root.getAttribute(DRAWN);
        root.setAttribute(DRAWN, 'ask');
        const { columnRuleColor, outlineColor, textDecorationColor, textEmphasisColor, caretColor, webkitTextStrokeColor } = getComputedStyle(root);
        signals = [columnRuleColor, outlineColor, textDecorationColor, textEmphasisColor].map(parseColor);
        surfaces = [caretColor, webkitTextStrokeColor].map(parseColor);
        if (mark === null)
            root.removeAttribute(DRAWN);
        else
            root.setAttribute(DRAWN, mark);
    };
    const isSignal = (ink) => ink[3] > 0.9 && signals.some(each => isSame(ink, each));
    /** What lies in its own place on the page: not turned, cut to a shape, or blended with what is under it. */
    const isFlat = (style) => {
        const [, b, c] = style.transform.match(/^matrix\(([^)]+)\)/)?.[1].split(',').map(Number) ?? [];
        return !b && !c && !style.transform.startsWith('matrix3d') && /^(none|0deg)$/.test(style.rotate) && style.clipPath === 'none' && style.filter === 'none' && style.mixBlendMode === 'normal' && (!style.maskImage || style.maskImage === 'none');
    };
    /**
     * Every box in a plain colour that the canvas can stand in for, in the order
     * they are painted. One on another can only be drawn if that is drawn too.
     */
    const readAreas = (memo) => {
        const found = new Map();
        const held = new Map();
        const edge = root.hasAttribute('data-_skeu-region') ? root.getBoundingClientRect() : null;
        /** Whether the canvas shows in `up`, given what is drawn of what it lies on. */
        const showsIn = (up) => {
            if (!up)
                return false;
            if (up === root)
                return true;
            let ok = held.get(up);
            if (ok === undefined) {
                const style = getComputedStyle(up);
                if (tracker.shapeOf(up))
                    ok = true;
                else if (!isFlat(style) || up.matches('dialog,[popover],[data-astryx-layer-root],[data-_skeu-scene],[data-astryx-theme]') || style.position === 'fixed' || (style.position === 'sticky' && canStick(up)))
                    ok = false;
                else if (/auto|scroll/.test(style.overflowX + style.overflowY) && (up.scrollHeight > up.clientHeight + 1 || up.scrollWidth > up.clientWidth + 1))
                    ok = false;
                else if (style.backgroundImage !== 'none')
                    ok = false;
                else
                    ok = parseColor(style.backgroundColor)[3] <= TINT || found.has(up);
                ok &&= showsIn(up.parentElement);
                held.set(up, ok);
            }
            return ok;
        };
        const isOnArea = (el) => {
            for (let up = el.parentElement; up && up !== root; up = up.parentElement)
                if (found.has(up))
                    return true;
            return false;
        };
        /** Whether something under it goes on being painted by the browser. */
        const covers = (el) => liesOver(el, root, other => {
            const area = found.get(other);
            return area !== undefined && !area.hasText && !other.querySelector('svg,img,video,canvas,input');
        });
        for (const el of root.querySelectorAll('*')) {
            if (!(el instanceof HTMLElement) || Math.min(el.offsetWidth, el.offsetHeight) < 4)
                continue;
            const style = getComputedStyle(el);
            const ink = parseColor(style.backgroundColor);
            if (ink[3] <= TINT || style.backgroundImage !== 'none' || style.visibility !== 'visible' || isAstryx(el) || tracker.shapeOf(el) || !isOwn(el))
                continue;
            if (el.matches('[data-skeu-shape],[data-_skeu-scene],[data-_skeu-clear],[popover],dialog,input,textarea,select,img,video,iframe,mark,code'))
                continue;
            if (!isFlat(style) || style.display === 'inline')
                continue;
            const isTile = parseFloat(style.borderTopLeftRadius) >= 2 || Math.min(el.offsetWidth, el.offsetHeight) <= TILE;
            const isSolid = isTile && hue(ink) * ink[3] >= HUE && !surfaces.some(each => isSame(ink, each));
            // Asked first, as this is how a scroller with something to draw in it is found.
            const isOnPage = (isSolid || Boolean(el.querySelector('svg'))) && tracker.reaches(el, memo, TINT);
            if (!showsIn(el.parentElement) || !(isOnPage || isOnArea(el) || tracker.reaches(el, memo, TINT)))
                continue;
            const box = el.getBoundingClientRect();
            // A scroller's canvas fades out along its sides, and so would this.
            if (edge && (box.left < edge.left + 10 || box.right > edge.right - 10))
                continue;
            if (covers(el))
                continue;
            const hasText = Boolean(el.textContent.trim());
            found.set(el, { el, look: isSolid ? 'solid' : 'plain', ink, hasText, isHovered: false });
        }
        return found;
    };
    /** Keeps those that are made of something, and what they and the pictures lie on. */
    const pick = (found, svgs) => {
        const kept = new Set();
        const keep = (el) => {
            for (let up = el.parentElement; up && up !== root; up = up.parentElement) {
                const area = found.get(up);
                if (area)
                    kept.add(area);
            }
        };
        for (const svg of svgs)
            keep(svg);
        let count = 0;
        for (const area of found.values()) {
            if (area.look !== 'solid' || ++count > MOST)
                continue;
            kept.add(area);
            keep(area.el);
            const track = found.get(area.el.parentElement);
            if (track?.look === 'plain' && !track.hasText && track.el.offsetHeight <= Math.min(48, area.el.offsetHeight + 6))
                track.look = 'track';
        }
        return [...found.values()].filter(area => kept.has(area));
    };
    /** Astryx's own drawings have a look already, and an app may ask to be left alone. */
    const isOwn = (el) => {
        if (el.closest('[data-skeu-shape="none"],[data-_skeu-canvas]'))
            return false;
        const host = el.closest('[class*="astryx-"]');
        return !host || !root.contains(host) || !isAstryx(host) || HOLDS.some(name => host.classList.contains(name));
    };
    /** Whether the canvas shows in all there is between a drawing and the area it is on. */
    const showsOn = (svg, area) => {
        for (let up = svg.parentElement; up && up !== area; up = up.parentElement) {
            const style = getComputedStyle(up);
            if (parseColor(style.backgroundColor)[3] > TINT || style.backgroundImage !== 'none' || !isFlat(style) || /auto|scroll/.test(style.overflowX + style.overflowY) || /fixed|sticky/.test(style.position))
                return false;
        }
        return true;
    };
    const scan = () => {
        const covered = [...drawn];
        for (const [el] of covered)
            el.setAttribute(DRAWN, 'read');
        const memo = new Map();
        readSignals();
        const found = new Map();
        const boxes = readAreas(memo);
        for (const svg of root.querySelectorAll('svg')) {
            const box = svg.getBoundingClientRect();
            if (box.width < LEAST.width || box.height < LEAST.height || svg.parentElement?.closest('svg') || !isOwn(svg))
                continue;
            let on = svg.parentElement;
            while (on && on !== root && !boxes.has(on))
                on = on.parentElement;
            const under = boxes.get(on)?.ink ?? null;
            if (!(under ? showsOn(svg, on) : tracker.reaches(svg, memo, TINT)))
                continue;
            const parts = readParts(svg);
            if (!parts.length)
                continue;
            found.set(svg, { ...(pictures.get(svg) ?? { svg, under: null, pieces: [], outlines: '', isReady: false, changedAt: 0, heldUntil: 0 }), under, parts, measuredFor: '' });
        }
        pictures = found;
        areas = pick(boxes, found.keys());
        // Read once more, so that nothing fades when they are covered again.
        for (const [el] of covered)
            void getComputedStyle(el).opacity;
        for (const [el, mark] of covered)
            el.setAttribute(DRAWN, mark);
        tidy(new Set([...pictures.values()].flatMap(({ pieces }) => pieces.map(({ key }) => key))));
    };
    /** Measures one drawing from its own corner, and says which outlines it needs. */
    const measurePicture = (picture, zoom) => {
        const { svg, parts } = picture;
        const corner = svg.getBoundingClientRect();
        const needed = [];
        const frame = getComputedStyle(svg);
        const corners = cornersOf(frame, corner.width / zoom, corner.height / zoom);
        const soft = Math.max(...corners) * 0.3;
        const shown = frame.overflowX === 'visible' ? null : [0, 0, corner.width / zoom, corner.height / zoom];
        picture.pieces = [];
        for (const { el, opacity, hasFill, hasLine, clips } of parts) {
            const matrix = el.getScreenCTM();
            if (!el.isConnected || !matrix)
                continue;
            const style = getComputedStyle(el);
            const m = new DOMMatrix([matrix.a, matrix.b, matrix.c, matrix.d, matrix.e - corner.left, matrix.f - corner.top].map(v => v / zoom));
            const own = el.getBBox();
            const isSquare = (Math.abs(m.b) < 1e-4 && Math.abs(m.c) < 1e-4);
            const scale = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
            const place = ({ x, y, width, height }, by = m) => {
                const points = [[x, y], [x + width, y], [x, y + height], [x + width, y + height]].map(([px, py]) => [by.a * px + by.c * py + by.e, by.b * px + by.d * py + by.f]);
                const [xs, ys] = [points.map(p => p[0]), points.map(p => p[1])];
                return [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
            };
            const at = place(own);
            let held = shown;
            for (const { rect, host } of clips) {
                const by = host.getScreenCTM();
                if (!by)
                    continue;
                const edge = place(rect.getBBox(), new DOMMatrix([by.a, by.b, by.c, by.d, by.e - corner.left, by.f - corner.top].map(v => v / zoom)));
                held = held ? meet(held, edge) : edge;
            }
            for (const isArea of [true, false]) {
                if (isArea ? !hasFill : !hasLine)
                    continue;
                const width = isArea ? 0 : parseFloat(style.strokeWidth) * (style.vectorEffect === 'non-scaling-stroke' ? 1 / zoom : scale);
                const isDashed = !isArea && style.strokeDasharray !== 'none';
                let [x, y, w, h] = [at[0] - width / 2, at[1] - width / 2, at[2] + width, at[3] + width];
                // It is cut off only where it does run out.
                const edge = soft - 1;
                const runsOut = held && (x < held[0] + edge || y < held[1] + edge || x + w > held[0] + held[2] - edge || y + h > held[1] + held[3] - edge);
                /** A line that runs straight across or down, which is a box as well. */
                const isRule = !isArea && isSquare && !isDashed && (el.tagName === 'line' || el.tagName === 'path') && Math.min(own.width, own.height) === 0;
                if (isRule) {
                    const past = style.strokeLinecap === 'butt' ? 0 : width / 2;
                    if (at[3] === 0)
                        [x, w] = [at[0] - past, at[2] + 2 * past];
                    else
                        [y, h] = [at[1] - past, at[3] + 2 * past];
                }
                const ink = parseColor(isArea ? style.fill : style.stroke);
                const strength = opacity * parseFloat(isArea ? style.fillOpacity : style.strokeOpacity);
                const isSolid = strength * ink[3] > 0.5 && !isDashed && (isArea ? Math.min(w, h) >= 3 : width >= 1.25);
                const rx = parseFloat(style.rx) || (style.rx === 'auto' ? parseFloat(style.ry) : 0) || 0;
                const round = el.tagName === 'circle' ? Math.min(w, h) / 2 : isRule ? (style.strokeLinecap === 'round' ? width / 2 : 0) : rx * scale;
                const boxed = el.tagName === 'path' && isArea && isSquare && m.a > 0 && m.d > 0 ? boxCorners(el.getAttribute('d') ?? '', own) : null;
                const piece = {
                    look: isSolid ? 'solid' : isArea && !isDashed && strength * ink[3] > 0.08 && Math.min(w, h) >= 24 && plotOf(svg) ? 'wash' : 'plain', key: '', box: [x, y, w, h], radii: boxed ? [boxed[0] * scale, boxed[1] * scale, boxed[2] * scale, boxed[3] * scale] : [round, round, round, round],
                    thick: isArea ? Math.min(w, h) / 2 : width / 2, isArea, ink, opacity: strength, faint: strength * ink[3],
                    clip: runsOut ? { box: held, radii: held === shown ? corners : [0, 0, 0, 0] } : null, shape: null, isSignal: isSignal(ink), left: 0, top: 0,
                };
                picture.pieces.push(piece);
                const isBox = isRule || boxed || (isArea && isSquare && (el.tagName === 'rect' || (el.tagName === 'circle' && Math.abs(w - h) < 0.1)));
                if (isBox)
                    continue;
                // Its box in whole pixels, so an outline is found again wherever it lies.
                const pad = REACH;
                const [rw, rh] = [Math.ceil(w) + 2 * pad, Math.ceil(h) + 2 * pad];
                const detail = Math.min(2, Math.max(isArea ? 0.5 : 1, Math.sqrt((isArea ? TEXELS.area : TEXELS.line) / (rw * rh))));
                if (rw * rh > LARGEST || rw * detail > 4096 || rh * detail > 4096)
                    return [['', () => null]];
                const shape = ['d', 'points', 'x1', 'y1', 'x2', 'y2'].map(name => el.getAttribute(name) ?? '').join();
                const line = isArea ? style.fillRule : [width.toFixed(2), style.strokeLinecap, style.strokeLinejoin, isDashed && style.strokeDasharray, isDashed && style.strokeDashoffset].join();
                piece.key = [el.tagName, shape, own.width.toFixed(1), own.height.toFixed(1), rx, line, m.a.toFixed(3), m.b.toFixed(3), m.c.toFixed(3), m.d.toFixed(3), detail.toFixed(2)].join('|');
                piece.box = [x - pad, y - pad, rw, rh];
                needed.push([piece.key, () => {
                        const path = pathOf(el, own, rx);
                        if (!path)
                            return null;
                        sketch ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
                        const context = sketch;
                        // A new size also clears it.
                        const canvas = Object.assign(context.canvas, { width: Math.ceil(rw * detail), height: Math.ceil(rh * detail) });
                        const moved = new Path2D();
                        moved.addPath(path, new DOMMatrix([m.a, m.b, m.c, m.d, m.e - x + pad, m.f - y + pad]));
                        context.scale(canvas.width / rw, canvas.height / rh);
                        if (isArea)
                            context.fill(moved, style.fillRule);
                        else {
                            context.lineWidth = width;
                            context.lineCap = style.strokeLinecap;
                            context.lineJoin = style.strokeLinejoin;
                            context.miterLimit = parseFloat(style.strokeMiterlimit) || 4;
                            if (isDashed) {
                                const long = style.vectorEffect === 'non-scaling-stroke' ? 1 : scale;
                                context.setLineDash(style.strokeDasharray.split(/[\s,]+/).map(each => parseFloat(each) * long));
                                context.lineDashOffset = parseFloat(style.strokeDashoffset) * long;
                            }
                            context.stroke(moved);
                        }
                        const data = distances(context.getImageData(0, 0, canvas.width, canvas.height));
                        for (let i = 0; i < data.length; i++)
                            data[i] = Math.max(-1e3, Math.min(1e3, data[i] / detail));
                        return { width: canvas.width, height: canvas.height, data };
                    }]);
            }
        }
        const plot = plotOf(svg);
        if (plot) {
            const { left, top, width, height } = plot.getBoundingClientRect();
            const at = svg.getBoundingClientRect();
            const [x, y, w, h] = [(left - at.left) / zoom, (top - at.top) / zoom, width / zoom, height / zoom];
            // The rule it draws down through the point, on top of the plot.
            let focus = null;
            for (let next = plot.nextElementSibling; next; next = next.nextElementSibling) {
                const box = next.tagName === 'line' ? next.getBoundingClientRect() : null;
                if (box && box.width < 3 * zoom && box.height > height / 2)
                    focus = (box.left + box.width / 2 - at.left) / zoom;
            }
            // A point on a line is as big as it has to be to show what it is made of, if there is room.
            const points = picture.pieces.filter(({ key, isArea, look, box, radii }) => isArea && !key && look === 'solid' && box[2] < 2 * POINT && Math.abs(radii[0] * 2 - box[2]) < 0.1 && Math.abs(box[2] - box[3]) < 0.1);
            const middles = points.map(({ box }) => box[0] + box[2] / 2).sort((a, b) => a - b);
            const hasRoom = middles.every((middle, i) => !i || middle - middles[i - 1] < 1 || middle - middles[i - 1] > 3 * POINT);
            if (hasRoom && picture.pieces.some(({ isArea, look }) => !isArea && look === 'solid')) {
                // The marker a chart lays on the point being read would cover it, and it answers by itself.
                const middleOf = ({ box: [left, top, width, height] }) => [left + width / 2, top + height / 2];
                const isMarker = (piece) => {
                    const [mx, my] = middleOf(piece);
                    const own = (piece.key.startsWith('circle') || points.includes(piece)) && points.find(point => Math.hypot(middleOf(point)[0] - mx, middleOf(point)[1] - my) < 1);
                    return !!own && own !== piece;
                };
                picture.pieces = picture.pieces.filter(piece => !isMarker(piece));
                for (const piece of points) {
                    const [left, top, size] = piece.box;
                    Object.assign(piece, { box: [left + size / 2 - POINT, top + size / 2 - POINT, 2 * POINT, 2 * POINT], radii: [POINT, POINT, POINT, POINT], thick: POINT });
                }
            }
            const bars = picture.pieces.filter(piece => piece.isArea && !piece.key && !points.includes(piece));
            // Bars are as thick as each other, and as long as what they stand for.
            const kinds = (i) => new Set(bars.map(({ box }) => Math.round(box[i]))).size;
            const isAcross = bars.length > 1 && kinds(3) < kinds(2);
            for (const piece of picture.pieces) {
                const isBar = piece.isArea && !piece.key;
                if (piece.look !== 'plain' || piece.isArea)
                    piece.chart = { isAcross, focus, reach: !isBar ? [x, y, w, h] : isAcross ? [x, piece.box[1], w, piece.box[3]] : [piece.box[0], y, piece.box[2], h] };
            }
        }
        return needed;
    };
    /**
     * What cuts an element off on the page, from the scene's corner. Its corners
     * come from whichever box makes them. One given its own corners is not cut by a
     * box it just fills, or the glow round it would end in a square.
     */
    const clipOf = (el, box, origin, zoom, own) => {
        let clip = null;
        for (let up = el.parentElement; up && up !== root; up = up.parentElement) {
            const style = getComputedStyle(up);
            if (style.overflowX === 'visible' && style.overflowY === 'visible')
                continue;
            const { left, top, width, height } = up.getBoundingClientRect();
            const each = [(left - origin.left) / zoom, (top - origin.top) / zoom, width / zoom, height / zoom];
            const radii = cornersOf(style, each[2], each[3]);
            const isFilled = own?.every((r, i) => radii[i] <= r + 0.6);
            const [soft, x, y] = [isFilled ? -0.6 : Math.max(...radii) * 0.3 + 0.5, box[0], box[1]];
            if (x >= each[0] + soft && y >= each[1] + soft && x + box[2] <= each[0] + each[2] - soft && y + box[3] <= each[1] + each[3] - soft)
                continue;
            if (!clip)
                clip = { box: each, radii };
            else {
                const both = meet(clip.box, each);
                const near = (a, b) => Math.abs(a - b) < 1;
                const corner = (i, of, right, bottom, r) => near(right ? of[0] + of[2] : of[0], right ? both[0] + both[2] : both[0]) && near(bottom ? of[1] + of[3] : of[1], bottom ? both[1] + both[3] : both[1]) ? r : 0;
                const sides = [[false, false], [true, false], [true, true], [false, true]];
                const inner = clip;
                clip = { box: both, radii: sides.map(([r, b], i) => Math.max(corner(i, inner.box, r, b, inner.radii[i]), corner(i, each, r, b, radii[i]))) };
            }
        }
        return clip;
    };
    const shapeOver = (el) => {
        let shape;
        for (let at = el.parentElement; at && !shape; at = at === root ? null : at.parentElement)
            shape = tracker.shapeOf(at);
        return shape ?? null;
    };
    /** Reads only. `x` and `y` are where the scene starts in the drawing. */
    const measure = (dx = 0, dy = 0) => {
        const origin = readScene(root);
        const zoom = root.dataset._skeuScene === 'layer' && root.offsetWidth ? root.getBoundingClientRect().width / root.offsetWidth || 1 : 1;
        const pieces = [];
        const start = performance.now();
        let [now, isSettled, spent] = ['', true, 0];
        next = new Map();
        const put = (piece, x, y, clip, shape) => {
            const move = (box) => [box[0] + x + dx, box[1] + y + dy, box[2], box[3]];
            let held = piece.clip && { ...piece.clip, box: move(piece.clip.box) };
            if (clip) {
                const page = [clip.box[0] + dx, clip.box[1] + dy, clip.box[2], clip.box[3]];
                held = held ? { box: meet(held.box, page), radii: held.radii } : { box: page, radii: clip.radii };
            }
            const box = move(piece.box);
            // A floor or a sky runs out of the picture on both sides, so it has no edges to round.
            const isBackdrop = piece.look === 'solid' && piece.isArea && held !== null && !piece.key &&
                ((box[0] < held.box[0] + 1 && box[0] + box[2] > held.box[0] + held.box[2] - 1) || (box[1] < held.box[1] + 1 && box[1] + box[3] > held.box[1] + held.box[3] - 1));
            const chart = piece.chart && { ...piece.chart, reach: move(piece.chart.reach), focus: piece.chart.focus === null ? null : piece.chart.focus + x + dx };
            pieces.push({ ...piece, chart, look: isBackdrop ? 'plain' : piece.look, box, clip: held, shape, left: origin.left - dx, top: origin.top - dy });
        };
        for (const area of areas) {
            const { el, look, hasText } = area;
            if (!el.isConnected || !el.checkVisibility())
                continue;
            const { left, top, width, height } = el.getBoundingClientRect();
            if (width < 0.5 || height < 0.5)
                continue;
            const style = getComputedStyle(el);
            const isHovered = el.matches(':hover');
            if (isHovered || area.isHovered) {
                // Its own paint is hidden, so it takes that back to say what it is now.
                area.isHovered = isHovered;
                const mark = el.getAttribute(DRAWN);
                el.setAttribute(DRAWN, 'read');
                area.ink = parseColor(style.backgroundColor);
                if (mark === null)
                    el.removeAttribute(DRAWN);
                else
                    el.setAttribute(DRAWN, mark);
            }
            const { ink } = area;
            let opacity = 1;
            for (let up = el; up && up !== root; up = up.parentElement)
                opacity *= Number(getComputedStyle(up).opacity);
            const box = [(left - origin.left) / zoom, (top - origin.top) / zoom, width / zoom, height / zoom];
            const radii = cornersOf(style, box[2], box[3]);
            const clip = clipOf(el, box, origin, zoom, radii);
            put({ look, key: '', box, radii, thick: Math.min(box[2], box[3]) / 2, isArea: true, ink, opacity, faint: 1, clip: null, shape: null, isSignal: isSignal(ink), hasText, left: 0, top: 0 }, 0, 0, clip, shapeOver(el));
            next.set(el, 'area');
            now += `${ink.map(v => v.toFixed(2))},${opacity.toFixed(2)};`;
        }
        for (const picture of pictures.values()) {
            const { svg } = picture;
            const corner = svg.getBoundingClientRect();
            if (!svg.isConnected || !corner.width || !svg.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
                continue;
            const matrix = svg.getScreenCTM();
            const size = [corner.width, corner.height, matrix?.a, matrix?.d, era].map(v => (v ?? 0).toFixed(2)).join();
            // A picture that only moved with the page is measured already.
            if (!picture.isReady && !picture.outlines) {
                // Those out of sight wait until they are scrolled to, and the rest take turns.
                const isNear = corner.bottom > -NEAR && corner.top < innerHeight + NEAR;
                if (!isNear || spent > BUDGET) {
                    if (isNear)
                        isSettled = false;
                    now += 'waits;';
                    continue;
                }
            }
            const isLive = !picture.isReady || svg.matches(':hover') || svg.getAnimations({ subtree: true }).length > 0;
            if (isLive || picture.measuredFor !== size) {
                let needed;
                try {
                    needed = measurePicture(picture, zoom);
                }
                catch {
                    // Whatever is odd about it, the browser can still show it.
                    pictures.delete(svg);
                    continue;
                }
                const outlines = needed.map(([key]) => key).join();
                const missing = needed.filter(([key]) => !rasters.has(key));
                if (outlines !== picture.outlines && picture.outlines && missing.length) {
                    if (start - picture.changedAt < STILL)
                        picture.heldUntil = start + STILL;
                    picture.changedAt = start;
                }
                picture.outlines = outlines;
                picture.measuredFor = size;
                picture.isReady = start >= picture.heldUntil;
                if (picture.isReady) {
                    for (const [key, make] of missing) {
                        if (spent > BUDGET) {
                            picture.isReady = false;
                            break;
                        }
                        const from = performance.now();
                        const made = make();
                        spent += performance.now() - from;
                        if (made)
                            rasters.set(key, made);
                        else {
                            // It is too large, or of a kind not known.
                            pictures.delete(svg);
                            picture.isReady = false;
                            break;
                        }
                    }
                }
                now += `${outlines.length},${picture.pieces.map(({ ink, opacity }) => [...ink, opacity].map(v => v.toFixed(2)).join()).join()}`;
            }
            if (!picture.isReady) {
                if (pictures.has(svg))
                    isSettled = false;
                now += 'waits;';
                continue;
            }
            const [x, y] = [(corner.left - origin.left) / zoom, (corner.top - origin.top) / zoom];
            const clip = clipOf(svg, [x, y, corner.width / zoom, corner.height / zoom], origin, zoom);
            const shape = shapeOver(svg);
            let faded = 1;
            for (let up = svg; up && up !== root; up = up.parentElement)
                faded *= Number(getComputedStyle(up).opacity);
            for (const piece of picture.pieces)
                put({ ...piece, under: picture.under, opacity: piece.opacity * faded }, x, y, clip, shape);
            for (const { el } of picture.parts)
                next.set(el, '');
            now += `${faded.toFixed(2)};`;
        }
        const hasChanged = now !== seen;
        seen = now;
        return { pieces, hasChanged, isSettled };
    };
    /** Hides the shapes that are drawn, and shows those that no longer are. */
    const cover = () => {
        release([...drawn.keys()].filter(el => !next.has(el)));
        for (const [el, mark] of next)
            if (el.getAttribute(DRAWN) !== mark)
                el.setAttribute(DRAWN, mark);
        drawn = next;
    };
    const dispose = () => {
        release(drawn.keys());
        drawn = new Map();
        pictures.clear();
        areas = [];
    };
    return { scan, measure, cover, dispose };
}
/** The tint of a row under the pointer may lie under a drawing. Nothing thicker may. */
const TINT = 0.15;
/** Whether a gradient is see-through all along, as the fill under a line is. */
function isFaint(svg, fill, opacity) {
    const id = fill.match(/#([^")]+)/)?.[1];
    const stops = id ? [...(svg.ownerDocument.getElementById(id)?.querySelectorAll('stop') ?? [])] : [];
    return stops.length > 0 && stops.every(stop => {
        const { stopColor, stopOpacity } = getComputedStyle(stop);
        return parseColor(stopColor)[3] * parseFloat(stopOpacity) * opacity <= 0.5;
    });
}
/** What a look's `pictures` has to work with. Lengths are CSS pixels, and light comes from the upper left. */
const HEAD = /* glsl */ `
const float REACH = ${REACH}.; // room round a drawn outline, inside its box
uniform sampler2D u_outline;
uniform vec2 u_half;        // of its box
uniform vec4 u_radii;
uniform float u_isBox;      // it is one, so its edge need not be looked up
uniform float u_look;       // 0: material, 1: paint, 2: a groove, 3: the fill under a line
uniform float u_thick;      // half as thick as the piece is
uniform float u_isArea;     // 0 for a line
uniform vec4 u_ink, u_under; // its colour, and that of what it is on
uniform vec4 u_clip, u_clipRadii; // middle and half size, or nothing
uniform float u_isSignal;   // 1 for a colour that says something: the accent, a success, a warning, an error
uniform float u_hasText;
uniform float u_chart;      // 1 for a mark in a chart, and 2 for one in a chart that lies on its side
uniform float u_touch;      // 0 to 1, for one that a pointer is on
uniform float u_tap;        // 1 when it is pressed, and gone a moment later
uniform float u_ring;       // it rings when touched or pressed: from -1 to 1 and back, less each time
uniform vec2 u_pointer;     // from its middle
uniform float u_faint;      // how see-through a chart asked the fill under its line to be
uniform float u_opacity, u_time, u_dpr, u_dark;
uniform float u_windowLeft, u_windowTop, u_windowHeight; // from the scene to the window
in vec2 v_scene;
in vec2 v_local;
out vec4 outColor;
/** How far it is to the edge of the piece. Less than zero inside it. */
float away(vec2 p) {
  float box = roundedBox(p, u_half, u_radii);
  float drawn = textureLod(u_outline, clamp(p / u_half * .5 + .5, 0., 1.), 0.).r;
  return u_isBox > .5 ? box : drawn;
}
/** For a bar: how far from its middle line, how far up it, half its width, and its length, whichever way it stands. */
vec4 upright(vec2 p) { return u_chart > 1.5 ? vec4(p.y, p.x + u_half.x, u_half.yx * vec2(1., 2.)) : vec4(p.x, u_half.y - p.y, u_half * vec2(1., 2.)); }
/** Which way is out of it. */
vec2 outward(vec2 p) {
  // Across a wide shoulder, the small steps in an outline would show in the shine.
  vec2 e = vec2(mix(1., 2., u_isArea * smoothstep(5., 12., u_thick)), 0.);
  vec2 g = vec2(away(p + e.xy) - away(p - e.xy), away(p + e.yx) - away(p - e.yx));
  return g / max(length(g), .5);
}
/** Whether it is a point on a line, in a chart. */
bool isPoint() { return u_chart > .5 && u_isBox * u_isArea > .5 && u_radii.x + u_radii.z > 2. * min(u_half.x, u_half.y) - .1; }
/** Whether it is a bar in one. */
bool isBar() { return u_chart > .5 && u_isBox * u_isArea > .5 && !isPoint(); }
/** How much it is touched here: all of a bar, and a line near the pointer. A press sends a glint both ways along a line. */
float felt(vec2 p) {
  float x = p.x - u_pointer.x, run = (abs(x) - (1. - u_tap) * 240.) / 26.;
  return u_touch * mix(max(exp(-x * x / 1900.), u_tap * exp(-run * run)), 1., isPoint() ? 0. : u_isBox);
}
/** For the fill under a line: how far down from the line this is, by going up until there is an end to it. */
float fallen(vec2 p) {
  // The two sides are ends as well, and close by they would stop it short.
  float side = max(u_half.x - REACH - 14., 0.);
  vec2 q = vec2(clamp(p.x, -side, side), p.y);
  for (int i = 0; i < 12; i++) q.y -= max(-away(q), .5);
  return max(p.y - q.y, 0.);
}
/** How much of a pixel is inside, for a distance to an edge. */
float edge(float d) { return clamp(.5 - d * u_dpr, 0., 1.); }
/** A line may be drawn a little thicker than it is. An area keeps its size, which may be the point of it. */
float grown(float by) { return by * (1. - u_isArea); }
/** Which way the surface faces, for one that is rounded over within \`r\` of its edge and flat past that. */
vec3 rounded(vec2 p, float d, float r) {
  float t = clamp(1. + d / r, 0., 1.);
  return vec3(outward(p) * t, sqrt(max(1. - t * t, .02)));
}
/** The same for a box, with its shoulders turning the corner where two sides meet, and no mitre. */
vec4 pillow(vec2 p, float r) {
  vec4 radii = max(u_radii, vec4(min(r, min(u_half.x, u_half.y))));
  const vec2 e = vec2(.75, 0.);
  vec2 g = vec2(roundedBox(p + e.xy, u_half, radii) - roundedBox(p - e.xy, u_half, radii), roundedBox(p + e.yx, u_half, radii) - roundedBox(p - e.yx, u_half, radii));
  float d = roundedBox(p, u_half, radii), t = clamp(1. + d / r, 0., 1.);
  return vec4(g / max(length(g), .5) * t, sqrt(max(1. - t * t, .02)), d);
}
/** More or less light than a flat face gets, so a colour keeps its value where it lies flat. */
float lit(vec3 n) { const vec3 sun = normalize(vec3(-.45, -.68, .7)); return dot(n, sun) - sun.z; }
/** Where a lamp shows in a wet or polished surface. */
float shine(vec3 n, vec3 lamp, float size) { return smoothstep(1. - size, 1. - size * .25, dot(n, normalize(lamp))); }
/** What it throws on what is under it. */
vec4 shadow(vec2 p, vec2 by, float soft, float d, float a) { return vec4(0., 0., 0., a * smoothstep(soft, -soft, away(p - by) - d)); }
float light(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
/** For the fill under a line: as dense as it is said to be, however faint the chart wanted it. */
vec4 dense(vec4 c) { return c / max(u_faint, .02); }
/** Paint laid over paint. Both have their alpha multiplied in. */
vec4 over(vec4 top, vec4 under) { return top + under * (1. - top.a); }
`;
const TAIL = /* glsl */ `
/** A groove cut into the card, for a bar to lie in. */
vec4 groove(vec2 p) {
  float d = away(p);
  vec2 n = outward(p);
  float wall = exp(min(d, 0.) * .9);
  vec3 c = u_ink.rgb * (1. - wall * mix(.2, .5, u_dark) * max(-n.y, 0.));
  c += (1. - c) * wall * max(n.y, 0.) * mix(.25, .06, u_dark);
  return vec4(c, 1.) * edge(d);
}
#ifndef OWN_CHART
#ifndef OWN_WASH
/** The fill under a line is the light it sheds: strongest up by the line, more so at the pointer, and nearly gone at the foot. */
vec4 wash(vec2 p) {
  float by = fallen(p) / (48. + 36. * felt(p));
  return vec4(u_ink.rgb, 1.) * edge(away(p)) * (.22 + (1.1 + .7 * felt(p)) * exp(-by));
}
#endif
vec4 mark(vec2 p) { return picture(p); }
#endif
void main() {
  vec4 c = u_look < .5 ? mark(v_local) : u_look < 1.5 ? vec4(u_ink.rgb, 1.) * edge(away(v_local)) : u_look < 2.5 ? groove(v_local) : wash(v_local);
  // Words on it were given a colour that can be read on this one.
  if (u_look < .5 && u_hasText > .5) c.rgb = mix(c.rgb, u_ink.rgb * c.a, .6 * smoothstep(-2., -7., away(v_local)));
  if (u_clip.z > 0.) c *= edge(roundedBox(v_scene - u_clip.xy, u_clip.zw, u_clipRadii));
  outColor = c * u_opacity * u_ink.a;
}
`;
/** How long a mark rings for. */
const RINGS = 1.6;
/** Draws charts and illustrations on top of a finished frame, the way a look's shader says. */
export function createPicturePass(kit, shader) {
    const { gl } = kit;
    const program = kit.program(HEAD + shader + TAIL);
    const textures = new Map();
    const blank = gl.createTexture();
    program.texture('u_outline', blank, 6);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, 1, 1, 0, gl.RED, gl.FLOAT, new Float32Array(1));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    const load = (key) => {
        let texture = textures.get(key);
        if (texture)
            return texture;
        const raster = rasters.get(key);
        if (!raster)
            return null;
        texture = gl.createTexture();
        textures.set(key, texture);
        program.texture('u_outline', texture, 6);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, raster.width, raster.height, 0, gl.RED, gl.FLOAT, raster.data);
        for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
            gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
        for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
            gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
        return texture;
    };
    /** Where a pointer was last on a chart, and how much it still is. */
    let at = null;
    let amount = 0;
    let taps = [];
    /** The marks that ring: for how long yet, how hard, and whether a pointer is still on each. */
    const ringing = new Map();
    const nameOf = (reach) => reach.map(Math.round).join();
    const isIn = ({ x, y }, [left, top, width, height]) => x >= left && x <= left + width && y >= top && y <= top + height;
    return {
        /** Takes in what touches the charts. Answers whether one of them has to be drawn again, and whether there is more to come. */
        feel(pointer, pressed, pieces, dt, isStill) {
            const charts = pieces.flatMap(({ chart }) => (chart ? [chart.reach] : []));
            const isOn = (spot) => charts.some(reach => isIn(spot, reach));
            taps = isStill ? [] : pressed.filter(tap => tap.age < 1 && isOn(tap));
            // A finger leaves no pointer behind, so where it was stands for it a while.
            const held = pressed.findLast(tap => tap.age < 1.6 && isOn(tap));
            const spot = pointer && isOn(pointer) ? pointer : held ?? null;
            // On a line it goes to the point that is being read.
            const focus = spot && pieces.find(({ chart }) => chart && chart.focus !== null && isIn(spot, chart.reach))?.chart?.focus;
            const goal = spot && { x: focus ?? spot.x, y: spot.y };
            const k = !at || isStill || amount < 0.05 || typeof focus !== 'number' ? 1 : 1 - Math.exp(-dt / 0.07);
            if (goal)
                at = { x: at ? at.x + (goal.x - at.x) * k : goal.x, y: goal.y };
            const was = amount;
            amount = isStill ? Number(!!goal) : amount + (Number(!!goal) - amount) * (1 - Math.exp(-dt / 0.09));
            if (!goal && amount < 0.01)
                amount = 0;
            let isRinging = false;
            for (const [name, ring] of ringing) {
                ring.since += dt;
                if (ring.since < RINGS)
                    isRinging = true;
                else if (!ring.isOn)
                    ringing.delete(name);
            }
            if (isStill)
                ringing.clear();
            else
                for (const reach of charts) {
                    const name = nameOf(reach), has = ringing.get(name), isOver = !!goal && isIn(goal, reach);
                    const tap = taps.find(tap => isIn({ x: focus ?? tap.x, y: tap.y }, reach));
                    if (tap && tap.age < (has?.since ?? 0.1))
                        ringing.set(name, { since: tap.age, force: 1, isOn: isOver });
                    else if (isOver && !has?.isOn)
                        ringing.set(name, { since: 0, force: 0.7, isOn: true });
                    else if (has)
                        has.isOn = isOver;
                    isRinging ||= isOver && !has;
                }
            return { isTouched: amount > 0 || was > 0 || isRinging, isMoving: isRinging || taps.length > 0 || !!held || (!!goal && !!at && Math.abs(goal.x - at.x) > 0.5) || Math.abs(amount - Number(!!goal)) > 0.01 };
        },
        draw(frame, pieces) {
            if (textures.size > 2 * MOST) {
                const used = new Set(pieces.map(({ key }) => key));
                for (const [key, texture] of textures) {
                    if (used.has(key))
                        continue;
                    gl.deleteTexture(texture);
                    textures.delete(key);
                }
            }
            const { view } = frame;
            const showing = pieces.filter(({ box: [x, y, width, height] }) => y + height + REACH > view.y && y - REACH < view.y + view.height && x + width + REACH > view.x && x - REACH < view.x + view.width);
            if (!showing.length)
                return;
            kit.bindScreen();
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            program.set({ u_view: [view.x, view.y, view.width, view.height], u_windowHeight: innerHeight, u_time: frame.time, u_dpr: frame.dpr, u_dark: frame.isDark });
            for (const { look, key, box: [x, y, width, height], radii, thick, isArea, ink, opacity, faint, clip, shape, under, isSignal = false, hasText = false, chart, left, top } of showing) {
                /** How much of it a spot is on, so one bar hands over to the next. */
                const on = (spot) => {
                    if (!chart)
                        return 0;
                    const [rx, ry, rw, rh] = chart.reach;
                    const away = Math.max(rx - spot.x, spot.x - rx - rw, ry - spot.y, spot.y - ry - rh);
                    return Math.max(0, 1 - Math.max(0, away) / 5);
                };
                const ring = chart ? ringing.get(nameOf(chart.reach)) : undefined;
                const texture = key ? load(key) : blank;
                if (!texture)
                    continue;
                program.texture('u_outline', texture, 6);
                const margin = key || look !== 'solid' ? (key ? 0 : 1) : REACH;
                program.set({
                    u_quad: [x - margin, y - margin, width + 2 * margin, height + 2 * margin], u_center: [x + width / 2, y + height / 2],
                    u_half: [width / 2, height / 2], u_radii: radii, u_isBox: !key, u_look: look === 'solid' ? 0 : look === 'plain' ? 1 : look === 'track' ? 2 : 3,
                    u_thick: thick, u_isArea: isArea, u_ink: ink, u_opacity: opacity, u_faint: faint, u_isSignal: isSignal, u_hasText: hasText,
                    u_chart: chart ? (chart.isAcross ? 2 : 1) : 0, u_touch: at ? amount * on(at) : 0,
                    u_tap: Math.max(0, ...taps.map(tap => on(tap) * Math.exp(-tap.age * 4.5))),
                    u_ring: ring && ring.since < RINGS ? ring.force * Math.exp(-ring.since * 3.4) * Math.sin(ring.since * 24) : 0,
                    u_pointer: at ? [at.x - x - width / 2, at.y - y - height / 2] : [0, 0],
                    u_under: under ?? (shape?.color[3] ? shape.color : frame.ground),
                    u_clip: clip ? [clip.box[0] + clip.box[2] / 2, clip.box[1] + clip.box[3] / 2, clip.box[2] / 2, clip.box[3] / 2] : [0, 0, 0, 0],
                    u_clipRadii: clip?.radii ?? [0, 0, 0, 0],
                    // Held still, it is lit as it would be at the top of the window.
                    u_windowLeft: frame.reducesMotion ? 0 : left, u_windowTop: frame.reducesMotion ? 0 : top,
                });
                gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            }
        },
    };
}

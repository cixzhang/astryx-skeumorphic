import { HOLDS, isAstryx } from './boxes.js';
import { boxCorners, distances, outline } from './outlines.js';
import { parseColor, readScene } from './tracker.js';
/** On a shape that the canvas stands in for. It can still be pointed at. */
const DRAWN = 'data-_skeu-mark';
export const PICTURES_CSS = `[${DRAWN}] { transition: none !important; }
[${DRAWN}=''] { opacity: 0 !important; }
[${DRAWN}=track] { background: none !important; }
`;
/** Smaller drawings are icons, or marks beside a word. */
const LEAST = { width: 60, height: 24 };
/** Past this it is a map or a code to scan, not a picture made of a few pieces. */
const MOST = 400;
/** How far past its edge a piece may throw light or shade. */
const REACH = 16;
/** About how many texels one outline gets, for an area and for a line, which needs more. */
const TEXELS = { area: 110_000, line: 160_000 };
/** The most pixels one may cover: no screen shows more at once. */
const LARGEST = 3_000_000;
/** Milliseconds a frame may spend on new outlines. */
const BUDGET = 12;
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
const cornersOf = (style) => [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius].map(r => parseFloat(r) || 0);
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
    let bars = [];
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
    const readBars = (memo) => {
        const found = [];
        const tracks = new Set();
        for (const el of root.querySelectorAll('div,span,i')) {
            const { offsetWidth: width, offsetHeight: height } = el;
            if (el.childNodes.length || Math.min(width, height) < 4 || Math.min(width, height) > 48 || Math.max(width, height) < 24 || isAstryx(el) || !isOwn(el))
                continue;
            const style = getComputedStyle(el);
            const ink = parseColor(style.backgroundColor);
            if (style.backgroundImage !== 'none' || ink[3] < 0.9 || hue(ink) < 0.12 || el.matches('[data-_skeu-lit]'))
                continue;
            const parent = el.parentElement;
            const under = getComputedStyle(parent);
            const back = parseColor(under.backgroundColor);
            const isTrack = parent !== root && !isAstryx(parent) && parent.offsetHeight <= height + 6 && !parent.textContent.trim() && under.backgroundImage === 'none' && back[3] > 0.02;
            if (!tracker.reaches(isTrack ? parent : el, memo, TINT))
                continue;
            if (isTrack && !tracks.has(parent)) {
                tracks.add(parent);
                found.push({ el: parent, opacity: Number(under.opacity), look: 'track', ink: back });
            }
            found.push({ el, opacity: Number(style.opacity) * (isTrack ? Number(under.opacity) : 1), look: 'solid', ink });
        }
        return found.slice(0, MOST);
    };
    /** Astryx's own drawings have a look already, and an app may ask to be left alone. */
    const isOwn = (el) => {
        if (el.closest('[data-skeu-shape="none"],[data-_skeu-canvas]'))
            return false;
        const host = el.closest('[class*="astryx-"]');
        return !host || !root.contains(host) || !isAstryx(host) || HOLDS.some(name => host.classList.contains(name));
    };
    /**
     * What a picture lies on, from the outside in: boxes in a plain colour, which
     * have to be drawn as well, or they would hide it. Null if it cannot be reached.
     */
    const readBacking = (svg, memo) => {
        if (tracker.reaches(svg, memo, TINT))
            return [];
        const found = [];
        for (let up = svg.parentElement; up && up !== root; up = up.parentElement) {
            const style = getComputedStyle(up);
            const ink = parseColor(style.backgroundColor);
            // Its colour may change under the pointer, and nothing would tell of that.
            if (style.backgroundImage !== 'none' || isAstryx(up) || up.matches('button,a,label,[role="button"],[tabindex],[data-_skeu-lit],[data-skeu-shape],[data-_skeu-scene]'))
                return null;
            if (/fixed|sticky/.test(style.position) || /auto|scroll/.test(style.overflowX + style.overflowY))
                return null;
            if (ink[3] <= TINT)
                continue;
            // A scroller's canvas fades out along its sides, and so would this.
            const [box, edge] = [up.getBoundingClientRect(), root.getBoundingClientRect()];
            if (root.hasAttribute('data-_skeu-region') && (box.left < edge.left + 10 || box.right > edge.right - 10))
                return null;
            found.unshift({ el: up, opacity: Number(style.opacity), look: 'plain', ink });
            if (tracker.reaches(up, memo, TINT))
                return found;
        }
        return null;
    };
    const scan = () => {
        const covered = [...drawn];
        for (const [el] of covered)
            el.setAttribute(DRAWN, 'read');
        const memo = new Map();
        const found = new Map();
        const backing = new Map();
        for (const svg of root.querySelectorAll('svg')) {
            const box = svg.getBoundingClientRect();
            if (box.width < LEAST.width || box.height < LEAST.height || svg.parentElement?.closest('svg') || !isOwn(svg))
                continue;
            const under = readBacking(svg, memo);
            const parts = under ? readParts(svg) : [];
            if (!parts.length)
                continue;
            for (const each of under)
                if (!backing.has(each.el))
                    backing.set(each.el, each);
            found.set(svg, { ...(pictures.get(svg) ?? { svg, under: null, pieces: [], outlines: '', isReady: false, changedAt: 0, heldUntil: 0 }), under: under.at(-1)?.ink ?? null, parts, measuredFor: '' });
        }
        pictures = found;
        bars = [...backing.values(), ...readBars(memo)];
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
        const corners = cornersOf(frame);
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
                    look: isSolid ? 'solid' : 'plain', key: '', box: [x, y, w, h], radii: boxed ? [boxed[0] * scale, boxed[1] * scale, boxed[2] * scale, boxed[3] * scale] : [round, round, round, round],
                    thick: isArea ? Math.min(w, h) / 2 : width / 2, isArea, ink, opacity: strength,
                    clip: runsOut ? { box: held, radii: held === shown ? corners : [0, 0, 0, 0] } : null, shape: null, left: 0, top: 0,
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
        return needed;
    };
    /** What cuts an element off on the page, from the scene's corner. Its corners come from whichever box makes them. */
    const clipOf = (el, box, origin, zoom) => {
        let clip = null;
        for (let up = el.parentElement; up && up !== root; up = up.parentElement) {
            const style = getComputedStyle(up);
            if (style.overflowX === 'visible' && style.overflowY === 'visible')
                continue;
            const { left, top, width, height } = up.getBoundingClientRect();
            const each = [(left - origin.left) / zoom, (top - origin.top) / zoom, width / zoom, height / zoom];
            const radii = cornersOf(style);
            const [soft, x, y] = [Math.max(...radii) * 0.3 + 0.5, box[0], box[1]];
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
        let [now, isSettled] = ['', true];
        next = new Map();
        const put = (piece, x, y, clip, shape) => {
            const move = (box) => [box[0] + x + dx, box[1] + y + dy, box[2], box[3]];
            let held = piece.clip && { ...piece.clip, box: move(piece.clip.box) };
            if (clip) {
                const page = [clip.box[0] + dx, clip.box[1] + dy, clip.box[2], clip.box[3]];
                held = held ? { box: meet(held.box, page), radii: held.radii } : { box: page, radii: clip.radii };
            }
            pieces.push({ ...piece, box: move(piece.box), clip: held, shape, left: origin.left - dx, top: origin.top - dy });
        };
        for (const { el, opacity, look, ink } of bars) {
            if (!el.isConnected)
                continue;
            const { left, top, width, height } = el.getBoundingClientRect();
            if (width < 0.5 || height < 0.5)
                continue;
            const style = getComputedStyle(el);
            const box = [(left - origin.left) / zoom, (top - origin.top) / zoom, width / zoom, height / zoom];
            const radii = cornersOf(style);
            const clip = clipOf(el, box, origin, zoom);
            put({ look, key: '', box, radii, thick: Math.min(box[2], box[3]) / 2, isArea: true, ink, opacity, clip: null, shape: null, left: 0, top: 0 }, 0, 0, clip, shapeOver(el));
            next.set(el, look === 'solid' ? '' : 'track');
            now += `${ink.map(v => v.toFixed(2))};`;
        }
        for (const picture of pictures.values()) {
            const { svg } = picture;
            const corner = svg.getBoundingClientRect();
            if (!svg.isConnected || !corner.width || !svg.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
                continue;
            const matrix = svg.getScreenCTM();
            const size = [corner.width, corner.height, matrix?.a, matrix?.d, era].map(v => (v ?? 0).toFixed(2)).join();
            // A picture that only moved with the page is measured already.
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
                        if (performance.now() - start > BUDGET && pieces.length + missing.length > 1) {
                            picture.isReady = false;
                            break;
                        }
                        const made = make();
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
        bars = [];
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
uniform sampler2D u_outline;
uniform vec2 u_half;        // of its box
uniform vec4 u_radii;
uniform float u_isBox;      // it is one, so its edge need not be looked up
uniform float u_look;       // 0: material, 1: paint, 2: a groove
uniform float u_thick;      // half as thick as the piece is
uniform float u_isArea;     // 0 for a line
uniform vec4 u_ink, u_under; // its colour, and that of what it is on
uniform vec4 u_clip, u_clipRadii; // middle and half size, or nothing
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
/** Which way is out of it. */
vec2 outward(vec2 p) {
  // Across a wide shoulder, the small steps in an outline would show in the shine.
  vec2 e = vec2(mix(1., 2., u_isArea * smoothstep(5., 12., u_thick)), 0.);
  vec2 g = vec2(away(p + e.xy) - away(p - e.xy), away(p + e.yx) - away(p - e.yx));
  return g / max(length(g), .5);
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
/** More or less light than a flat face gets, so a colour keeps its value where it lies flat. */
float lit(vec3 n) { const vec3 sun = normalize(vec3(-.45, -.68, .7)); return dot(n, sun) - sun.z; }
/** Where a lamp shows in a wet or polished surface. */
float shine(vec3 n, vec3 lamp, float size) { return smoothstep(1. - size, 1. - size * .25, dot(n, normalize(lamp))); }
/** What it throws on what is under it. */
vec4 shadow(vec2 p, vec2 by, float soft, float d, float a) { return vec4(0., 0., 0., a * smoothstep(soft, -soft, away(p - by) - d)); }
float light(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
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
void main() {
  vec4 c = u_look < .5 ? picture(v_local) : u_look < 1.5 ? vec4(u_ink.rgb, 1.) * edge(away(v_local)) : groove(v_local);
  if (u_clip.z > 0.) c *= edge(roundedBox(v_scene - u_clip.xy, u_clip.zw, u_clipRadii));
  outColor = c * u_opacity * u_ink.a;
}
`;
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
    return {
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
            for (const { look, key, box: [x, y, width, height], radii, thick, isArea, ink, opacity, clip, shape, under, left, top } of showing) {
                const texture = key ? load(key) : blank;
                if (!texture)
                    continue;
                program.texture('u_outline', texture, 6);
                const margin = key || look !== 'solid' ? (key ? 0 : 1) : REACH;
                program.set({
                    u_quad: [x - margin, y - margin, width + 2 * margin, height + 2 * margin], u_center: [x + width / 2, y + height / 2],
                    u_half: [width / 2, height / 2], u_radii: radii, u_isBox: !key, u_look: look === 'solid' ? 0 : look === 'plain' ? 1 : 2,
                    u_thick: thick, u_isArea: isArea, u_ink: ink, u_opacity: opacity,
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

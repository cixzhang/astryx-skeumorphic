import { parseColor, readScene } from './tracker.js';
/** On an icon that the canvas stands in for. Clipped, it can still be measured, read out and pressed. */
const DRAWN = 'data-_skeu-icon';
export const ICONS_CSS = `[${DRAWN}] { clip-path: inset(50%) !important; }\n`;
/** Icons, and the two marks Astryx draws outside its icons. */
const ICONS = '.astryx-icon > svg, svg.astryx-checkbox-indicator-check, .astryx-step-indicator, .astryx-step-indicator > svg';
const MARKS = '.astryx-checkbox-indicator, .astryx-radio-indicator';
/** The tint of a ghost button under the pointer may lie over its icon. Nothing thicker may. */
const TINT = 0.15;
/** Texels across an icon, and round it for what spills over its edge. */
const INNER = 96;
const PAD = 32;
const CELL = INNER + 2 * PAD;
const COLUMNS = 8;
/** Null for an icon that has to stay as it is. */
const cells = new Map();
/** The second colour of those that have one, as CSS. */
const tones = new Map();
/** Squared distance to the nearest zero along one line, after Felzenszwalb and Huttenlocher. */
function sweep(grid, offset, stride, f, v, z) {
    v[0] = 0;
    z[0] = -1e20;
    z[1] = 1e20;
    f[0] = grid[offset];
    for (let q = 1, k = 0; q < CELL; q++) {
        f[q] = grid[offset + q * stride];
        let s;
        do {
            const r = v[k];
            s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2;
        } while (s <= z[k] && --k > -1);
        k++;
        v[k] = q;
        z[k] = s;
        z[k + 1] = 1e20;
    }
    for (let q = 0, k = 0; q < CELL; q++) {
        while (z[k + 1] < q)
            k++;
        grid[offset + q * stride] = f[v[k]] + (q - v[k]) ** 2;
    }
}
/** How far each texel is from the edge of the lines, less than zero inside them. */
function distances(alpha) {
    const size = CELL * CELL;
    const [outer, inner] = [new Float64Array(size), new Float64Array(size)];
    for (let i = 0; i < size; i++) {
        const a = alpha[i * 4 + 3] / 255;
        outer[i] = a === 1 ? 0 : a === 0 ? 1e20 : Math.max(0, 0.5 - a) ** 2;
        inner[i] = a === 1 ? 1e20 : a === 0 ? 0 : Math.max(0, a - 0.5) ** 2;
    }
    const [f, v, z] = [new Float64Array(CELL), new Uint16Array(CELL), new Float64Array(CELL + 1)];
    for (const grid of [outer, inner]) {
        for (let x = 0; x < CELL; x++)
            sweep(grid, x, CELL, f, v, z);
        for (let y = 0; y < CELL; y++)
            sweep(grid, y * CELL, 1, f, v, z);
    }
    return Float32Array.from(outer, (d, i) => Math.sqrt(d) - Math.sqrt(inner[i]));
}
/** The outline of one SVG element, or null if it is of a kind that is not known. */
function outline(el) {
    const n = (name, rest = 0) => parseFloat(el.getAttribute(name) ?? '') || rest;
    const path = new Path2D(el.tagName === 'path' ? el.getAttribute('d') ?? '' : undefined);
    switch (el.tagName) {
        case 'path': break;
        case 'circle':
            path.arc(n('cx'), n('cy'), n('r'), 0, 2 * Math.PI);
            break;
        case 'ellipse':
            path.ellipse(n('cx'), n('cy'), n('rx'), n('ry'), 0, 0, 2 * Math.PI);
            break;
        case 'rect':
            path.roundRect(n('x'), n('y'), n('width'), n('height'), n('rx', n('ry')));
            break;
        case 'line':
            path.moveTo(n('x1'), n('y1'));
            path.lineTo(n('x2'), n('y2'));
            break;
        case 'polyline':
        case 'polygon': {
            const points = (el.getAttribute('points') ?? '').trim().split(/[\s,]+/).map(Number);
            for (let i = 0; i + 1 < points.length; i += 2)
                path.lineTo(points[i], points[i + 1]);
            if (el.tagName === 'polygon')
                path.closePath();
            break;
        }
        default: return null;
    }
    return path;
}
/**
 * Draws an icon into a cell: how much of its own colour is there, how much of
 * a second one, how far the lines are, and how much paint in all. Null for one
 * with more colours, or with anything besides plain shapes.
 */
function drawCell(svg) {
    if (svg.querySelector('[transform],[mask],[clip-path],[filter],[style]'))
        return null;
    const [left, top, width, height] = (svg.getAttribute('viewBox') ?? '').trim().split(/[\s,]+/).map(Number);
    if (!(width > 0 && height > 0))
        return null;
    // Only what is on the page has computed styles, and a mask is not.
    const isOnPage = svg.ownerDocument === document;
    const read = (el, name, rest) => isOnPage ? getComputedStyle(el).getPropertyValue(name) : el.closest(`[${name}]`)?.getAttribute(name) ?? rest;
    const [paint, lines] = [0, 1].map(() => {
        const canvas = Object.assign(document.createElement('canvas'), { width: CELL, height: CELL });
        const context = canvas.getContext('2d', { willReadFrequently: true });
        const scale = INNER / Math.max(width, height);
        context.translate(CELL / 2, CELL / 2);
        context.scale(scale, scale);
        context.translate(-left - width / 2, -top - height / 2);
        return context;
    });
    let tone = '';
    for (const el of svg.querySelectorAll('*')) {
        if (/^(g|title|desc)$/.test(el.tagName))
            continue;
        const path = outline(el);
        if (!path)
            return null;
        let faded = 1;
        for (let up = el; up !== svg; up = up.parentElement)
            faded *= Number(isOnPage ? getComputedStyle(up).opacity : up.getAttribute('opacity') ?? 1);
        const own = read(el, 'color', '');
        for (const kind of ['fill', 'stroke']) {
            const color = read(el, kind, kind === 'fill' ? 'black' : 'none');
            if (color === 'none' || color === 'transparent')
                continue;
            if (color.includes('url('))
                return null;
            const isInk = !isOnPage || color === own;
            if (!isInk) {
                if (tone && tone !== color)
                    return null;
                tone = color;
            }
            const opacity = faded * parseFloat(read(el, `${kind}-opacity`, '1'));
            for (const context of opacity > 0.6 ? [paint, lines] : [paint]) {
                context.globalAlpha = opacity;
                context.fillStyle = context.strokeStyle = isInk ? '#f00' : '#0f0';
                if (kind === 'fill')
                    context.fill(path, read(el, 'fill-rule', 'nonzero'));
                else {
                    context.lineWidth = parseFloat(read(el, 'stroke-width', '1'));
                    context.lineCap = read(el, 'stroke-linecap', 'butt');
                    context.lineJoin = read(el, 'stroke-linejoin', 'miter');
                    context.stroke(path);
                }
            }
        }
    }
    const { data } = paint.getImageData(0, 0, CELL, CELL);
    const far = distances(lines.getImageData(0, 0, CELL, CELL).data);
    const cell = new Uint8Array(CELL * CELL * 4);
    for (let i = 0; i < far.length; i++) {
        const a = data[i * 4 + 3];
        cell[i * 4] = (data[i * 4] * a) / 255;
        cell[i * 4 + 1] = (data[i * 4 + 1] * a) / 255;
        cell[i * 4 + 2] = Math.min(255, Math.max(0, (far[i] / PAD) * 127 + 128));
        cell[i * 4 + 3] = a;
    }
    return { cell, tone };
}
/** Follows the icons in a scene. The canvas stands in for each one it can draw. */
export function createIconTracker(root, tracker) {
    const tracked = new Map();
    let drawn = new Set();
    let next = new Set();
    let seen = '';
    /** The drawing of an icon. The theme may have laid a shape of its own over it, as a mask. */
    const sourceOf = (svg) => {
        const { maskImage } = getComputedStyle(svg);
        if (!maskImage || maskImage === 'none')
            return svg instanceof SVGSVGElement ? svg : null;
        const text = maskImage.match(/^url\("data:image\/svg\+xml(?:;[^,]*)?,(.*)"\)$/s)?.[1];
        if (!text)
            return null;
        try {
            const { documentElement } = new DOMParser().parseFromString(decodeURIComponent(text.replaceAll('\\"', '"')), 'image/svg+xml');
            return documentElement instanceof SVGSVGElement ? documentElement : null;
        }
        catch {
            return null;
        }
    };
    const scan = () => {
        const memo = new Map();
        tracked.clear();
        for (const svg of root.querySelectorAll(ICONS)) {
            if (!tracker.reaches(svg, memo, TINT))
                continue;
            const source = sourceOf(svg);
            if (!source)
                continue;
            const box = source.getAttribute('viewBox') ?? '';
            const isMask = source !== svg;
            const look = isMask ? '' : ['fill', 'stroke', 'stroke-width'].map(name => svg.getAttribute(name)).join();
            const key = `${box}|${look}|${source.innerHTML}`;
            if (!cells.has(key)) {
                let made = null;
                try {
                    made = drawCell(source);
                }
                catch {
                    // Whatever is odd about it, the browser can still show it.
                }
                cells.set(key, made?.cell ?? null);
                tones.set(key, made?.tone ?? '');
            }
            if (!cells.get(key))
                continue;
            const [, , width, height] = box.trim().split(/[\s,]+/).map(Number);
            tracked.set(svg, { key, tone: tones.get(key), aspect: width / height });
        }
    };
    /** Reads only. `x` and `y` are where the scene starts in the drawing. */
    const measure = (dx = 0, dy = 0) => {
        const origin = readScene(root);
        const isLayer = root.dataset._skeuScene === 'layer';
        const zoom = isLayer && root.offsetWidth ? root.getBoundingClientRect().width / root.offsetWidth || 1 : 1;
        const memo = new Map();
        const still = { opacity: 1, matrix: new DOMMatrixReadOnly(), isClear: true };
        const around = (el) => {
            if (!el || el === root)
                return still;
            let known = memo.get(el);
            if (!known) {
                const style = getComputedStyle(el);
                const up = around(el.parentElement);
                let { matrix } = up;
                if (style.rotate !== 'none')
                    matrix = matrix.rotate(parseFloat(style.rotate));
                if (style.scale !== 'none') {
                    const [sx, sy = sx] = style.scale.split(' ').map(parseFloat);
                    matrix = matrix.scale(sx, sy);
                }
                if (style.transform !== 'none')
                    matrix = matrix.multiply(new DOMMatrixReadOnly(style.transform));
                known = {
                    matrix,
                    opacity: up.opacity * Number(style.opacity),
                    // A row of a list, say, may take on a tint, which would lie over the drawing.
                    isClear: tracker.shapeOf(el) !== undefined || (up.isClear && parseColor(style.backgroundColor)[3] <= TINT),
                };
                memo.set(el, known);
            }
            return known;
        };
        const icons = [];
        next = new Set();
        let now = '';
        for (const [svg, { key, tone, aspect }] of tracked) {
            const { opacity: own, color, rotate, scale, transform } = getComputedStyle(svg);
            const up = around(svg.parentElement);
            if (!up.isClear || (svg.closest('[data-_skeu-lit="row"]') && !svg.closest(MARKS)))
                continue;
            next.add(svg);
            const box = svg.getBoundingClientRect();
            if (box.width < 1 || !svg.checkVisibility({ visibilityProperty: true }))
                continue;
            let { matrix } = up;
            if (rotate !== 'none')
                matrix = matrix.rotate(parseFloat(rotate));
            if (scale !== 'none') {
                const [sx, sy = sx] = scale.split(' ').map(parseFloat);
                matrix = matrix.scale(sx, sy);
            }
            if (transform !== 'none')
                matrix = matrix.multiply(new DOMMatrixReadOnly(transform));
            const { a, b, c, d } = matrix;
            const det = a * d - b * c;
            if (Math.abs(det) < 1e-4)
                continue;
            // What is left of the matrix once its growth is taken out: a turn, or a mirror.
            const grown = Math.sqrt(Math.abs(det));
            const turn = [(d / det) * grown, (-b / det) * grown, (-c / det) * grown, (a / det) * grown];
            const [width, height] = [svg.clientWidth * grown, svg.clientHeight * grown];
            let shape;
            for (let at = svg.parentElement; at && !shape; at = at === root ? null : at.parentElement)
                shape = tracker.shapeOf(at);
            const opacity = Number(own) * up.opacity;
            icons.push({
                key, turn, opacity,
                x: (box.left + box.width / 2 - origin.left) / zoom + dx,
                y: (box.top + box.height / 2 - origin.top) / zoom + dy,
                size: aspect > 1 ? Math.min(width, height * aspect) : Math.min(height, width / aspect),
                ink: parseColor(color),
                tone: tone ? parseColor(tone) : [0, 0, 0, 0],
                shape: shape ?? null,
                left: origin.left - dx,
                top: origin.top - dy,
            });
            // Not where it is: it goes along with what it is on, and that is watched already.
            now += [key.length, color, opacity.toFixed(2), ...turn.map(v => v.toFixed(2))].join();
        }
        const hasChanged = now !== seen;
        seen = now;
        return { icons, hasChanged };
    };
    /** Hides the icons that are drawn, and shows those that no longer are. */
    const cover = () => {
        for (const svg of drawn)
            if (!next.has(svg))
                svg.removeAttribute(DRAWN);
        for (const svg of next)
            if (!svg.hasAttribute(DRAWN))
                svg.setAttribute(DRAWN, '');
        drawn = next;
    };
    const dispose = () => {
        for (const svg of drawn)
            svg.removeAttribute(DRAWN);
        drawn = new Set();
        tracked.clear();
    };
    return { scan, measure, cover, dispose };
}
/** What a look's `icons` has to work with. Lengths are CSS pixels, and light comes from the upper left. */
const HEAD = /* glsl */ `
uniform sampler2D u_atlas;
uniform vec2 u_cell;        // its column and row
uniform vec2 u_atlasSize;   // in cells
uniform vec4 u_turn;
uniform float u_size;
uniform vec4 u_ink, u_tone; // the icon's colour, and a second one that some have
uniform vec4 u_under;       // the colour of what it is on
uniform float u_press, u_hover, u_on, u_opacity, u_time, u_dpr, u_dark;
uniform float u_windowLeft, u_windowTop, u_windowHeight; // from the scene to the window
in vec2 v_scene;
in vec2 v_local;
out vec4 outColor;
vec4 texel(vec2 p) {
  vec2 q = mat2(u_turn) * p / u_size * ${(INNER / CELL).toFixed(4)};
  q = clamp(q, -.49, .49) + .5;
  return texture(u_atlas, (u_cell + q) / u_atlasSize);
}
/** x: how much of the icon's colour is here. y: of the second. z: of both. */
vec3 paint(vec2 p) {
  float e = .25 / u_dpr;
  vec4 sum = texel(p + vec2(-e, -e)) + texel(p + vec2(e, -e)) + texel(p + vec2(-e, e)) + texel(p + vec2(e, e));
  return sum.xyw * .25;
}
/** How far it is to the edge of a line. Less than zero inside one. */
float away(vec2 p) { return (texel(p).z * 255. - 128.) / 127. * ${(PAD / INNER).toFixed(4)} * u_size; }
/** Which way is out of the line. */
vec2 outward(vec2 p) {
  const vec2 e = vec2(.4, 0.);
  vec2 g = vec2(away(p + e.xy) - away(p - e.xy), away(p + e.yx) - away(p - e.yx));
  return g / max(length(g), .2);
}
/** The lines again, moved and softened: a shadow, or a lit lip. */
float laid(vec2 p, vec2 by, float soft) { return smoothstep(soft, -soft, away(p - by)); }
float light(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
/** Paint laid over paint. Both have their alpha multiplied in. */
vec4 over(vec4 top, vec4 under) { return top + under * (1. - top.a); }
/** The icon as Astryx would show it. */
vec4 flatIcon(vec3 c) { return vec4(u_ink.rgb * c.x + u_tone.rgb * c.y, c.z); }
`;
const TAIL = /* glsl */ `
void main() { outColor = icon(v_local) * u_opacity * u_ink.a; }
`;
/** Draws icons on top of a finished frame, the way a look's shader says. */
export function createIconPass(kit, shader) {
    const { gl } = kit;
    const program = kit.program(HEAD + shader + TAIL);
    const atlas = gl.createTexture();
    let rows = 0;
    let slots = new Map();
    const upload = (key, slot) => gl.texSubImage2D(gl.TEXTURE_2D, 0, (slot % COLUMNS) * CELL, Math.floor(slot / COLUMNS) * CELL, CELL, CELL, gl.RGBA, gl.UNSIGNED_BYTE, cells.get(key));
    /** Puts what this frame needs in the atlas. It grows a few rows at a time. */
    const load = (icons) => {
        const wanted = new Set(icons.map(({ key }) => key));
        const missing = [...wanted].filter(key => !slots.has(key));
        if (!missing.length)
            return;
        if (slots.size + missing.length > rows * COLUMNS) {
            rows = Math.ceil(wanted.size / COLUMNS) + 2;
            slots = new Map([...wanted].map((key, i) => [key, i]));
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, COLUMNS * CELL, rows * CELL, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
            for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
                gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
            slots.forEach((slot, key) => upload(key, slot));
            return;
        }
        for (const key of missing) {
            upload(key, slots.size);
            slots.set(key, slots.size);
        }
    };
    return {
        draw(frame, icons) {
            const { view } = frame;
            const showing = icons.filter(({ x, y, size }) => y + size > view.y && y - size < view.y + view.height && x + size > view.x && x - size < view.x + view.width);
            if (!showing.length)
                return;
            kit.bindScreen();
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            program.texture('u_atlas', atlas, 7);
            load(showing);
            program.set({
                u_view: [view.x, view.y, view.width, view.height],
                u_atlasSize: [COLUMNS, rows], u_windowHeight: innerHeight,
                u_time: frame.time, u_dpr: frame.dpr, u_dark: frame.isDark,
            });
            for (const { key, x, y, size, turn, ink, tone, opacity, shape, left, top } of showing) {
                const slot = slots.get(key);
                const half = (size * CELL) / INNER / 2;
                program.set({
                    u_quad: [x - half, y - half, 2 * half, 2 * half], u_center: [x, y],
                    u_cell: [slot % COLUMNS, Math.floor(slot / COLUMNS)],
                    u_turn: turn, u_size: size, u_ink: ink, u_tone: tone, u_opacity: opacity,
                    u_under: shape?.color[3] ? shape.color : frame.ground,
                    u_press: shape?.press ?? 0, u_hover: shape?.hover ?? 0, u_on: shape?.on ?? 0,
                    // Held still, it is lit as it would be at the top of the window.
                    u_windowLeft: frame.reducesMotion ? 0 : left, u_windowTop: frame.reducesMotion ? 0 : top,
                });
                gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            }
        },
    };
}

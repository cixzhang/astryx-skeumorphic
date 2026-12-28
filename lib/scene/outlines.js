/** What the outlines of SVG drawings and of icons are read with. */
/** Further than any drawing is wide, squared. */
const FAR = 1e20;
/** Squared distance to the nearest zero along one line, after Felzenszwalb and Huttenlocher. */
function sweep(grid, n, offset, stride, f, v, z) {
    // Many lines are the same all along, and stay so.
    const first = grid[offset];
    let same = 1;
    while (same < n && grid[offset + same * stride] === first)
        same++;
    if (same === n)
        return;
    let k = -1;
    for (let q = 0; q < n; q++) {
        f[q] = grid[offset + q * stride];
        // Nothing here to be near to.
        if (f[q] >= FAR)
            continue;
        let s = -FAR;
        while (k >= 0) {
            const r = v[k];
            s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2;
            if (s > z[k])
                break;
            k--;
        }
        if (k < 0)
            s = -FAR;
        k++;
        v[k] = q;
        z[k] = s;
    }
    if (k < 0)
        return;
    z[k + 1] = FAR;
    for (let q = 0, at = 0; q < n; q++) {
        while (z[at + 1] < q)
            at++;
        grid[offset + q * stride] = f[v[at]] + (q - v[at]) ** 2;
    }
}
/** How far each texel is from the edge of what is painted, less than zero inside it. */
export function distances({ data, width, height }) {
    const size = width * height;
    const [outer, inner] = [new Float32Array(size), new Float32Array(size)];
    for (let i = 0; i < size; i++) {
        const a = data[i * 4 + 3] / 255;
        outer[i] = a === 1 ? 0 : a === 0 ? FAR : Math.max(0, 0.5 - a) ** 2;
        inner[i] = a === 1 ? FAR : a === 0 ? 0 : Math.max(0, a - 0.5) ** 2;
    }
    const most = Math.max(width, height);
    const [f, v, z] = [new Float64Array(most), new Uint16Array(most), new Float64Array(most + 1)];
    for (const grid of [outer, inner]) {
        for (let x = 0; x < width; x++)
            sweep(grid, height, x, width, f, v, z);
        for (let y = 0; y < height; y++)
            sweep(grid, width, y * width, 1, f, v, z);
    }
    for (let i = 0; i < size; i++)
        outer[i] = Math.sqrt(outer[i]) - Math.sqrt(inner[i]);
    return outer;
}
/** The outline of one SVG element, or null if it is of a kind that is not known. */
export function outline(el) {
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
 * The corners of a box that is written as a path, as charts write their bars, or
 * null if it is anything else. Top left, top right, bottom right, bottom left.
 */
export function boxCorners(d, { x: left, y: top, width, height }) {
    if (d.length > 400 || /[^MLHVAQCZ\d\s.,eE+-]/i.test(d) || !(width > 0 && height > 0))
        return null;
    const [right, bottom] = [left + width, top + height];
    const slack = Math.max(width, height) * 1e-3 + 1e-3;
    const near = (a, b) => Math.abs(a - b) < slack;
    /** How far along each side the straight part starts, from each corner. */
    const radii = [0, 0, 0, 0];
    let [x, y, startX, startY] = [0, 0, 0, 0];
    let starts = 0;
    for (const [, name, rest] of d.matchAll(/([a-z])([^a-z]*(?:e[^a-z]*)*)/gi)) {
        const kind = name.toUpperCase();
        const isRelative = name !== kind;
        const numbers = (rest.match(/[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi) ?? []).map(Number);
        if (kind === 'Z') {
            [x, y] = [startX, startY];
            continue;
        }
        const takes = { M: 2, L: 2, H: 1, V: 1, A: 7, Q: 4, C: 6 }[kind];
        if (!takes || !numbers.length || numbers.length % takes)
            return null;
        for (let i = 0; i < numbers.length; i += takes) {
            const [fromX, fromY] = [x, y];
            const end = numbers.slice(i, i + takes);
            const [bx, by] = isRelative ? [x, y] : [0, 0];
            if (kind === 'H')
                x = end[0] + bx;
            else if (kind === 'V')
                y = end[0] + by;
            else
                [x, y] = [end[takes - 2] + bx, end[takes - 1] + by];
            if (kind === 'M' && i === 0) {
                if (++starts > 1)
                    return null;
                [startX, startY] = [x, y];
            }
            const isOnEdge = near(x, left) || near(x, right) ? y > top - slack && y < bottom + slack : (near(y, top) || near(y, bottom)) && x > left - slack && x < right + slack;
            if (!isOnEdge)
                return null;
            if (kind === 'M' || (near(x, fromX) && near(y, fromY)))
                continue;
            if (kind === 'A' || kind === 'Q' || kind === 'C') {
                // From one side to the next, round the corner between them.
                const [isUp, isLeft] = [Math.min(y, fromY) - top < bottom - Math.max(y, fromY), Math.min(x, fromX) - left < right - Math.max(x, fromX)];
                const [cx, cy] = [isLeft ? left : right, isUp ? top : bottom];
                const [rx, ry] = [Math.abs(x - fromX), Math.abs(y - fromY)];
                const isRound = near(rx, ry) && ((near(x, cx) && near(fromY, cy)) || (near(y, cy) && near(fromX, cx)));
                if (!isRound || (kind === 'A' && (!near(end[0], rx) || end[3])))
                    return null;
                radii[isUp ? (isLeft ? 0 : 1) : isLeft ? 3 : 2] = rx;
            }
            else if (!near(x, fromX) && !near(y, fromY))
                return null;
        }
    }
    return starts === 1 ? radii : null;
}

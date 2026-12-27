/**
 * Our own morphs. TopoIcon's axes pick from the steps it knows, so these run
 * before it, on the lines an icon is drawn with, where a curve, a corner and
 * an end are still what they are.
 *
 * A contour is {start, curves, isClosed}, and a curve [c1, c2, end], or [end]
 * where it is straight. `morph(contour, amount)` returns another.
 */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const along = (p, v, k) => [p[0] + v[0] * k, p[1] + v[1] * k];
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
const mid = (a, b, t) => along(a, sub(b, a), t);
const turn = (a, b) => Math.atan2(cross(a, b), a[0] * b[0] + a[1] * b[1]);

/** An arc as curves of a quarter turn at most. */
function arc(from, {rx, ry, rot = 0, large, sweep}, to) {
  const spin = (rot * Math.PI) / 180;
  const [cos, sin] = [Math.cos(spin), Math.sin(spin)];
  const flat = p => [(p[0] * cos + p[1] * sin) / rx, (p[1] * cos - p[0] * sin) / ry];
  const back = p => [p[0] * rx * cos - p[1] * ry * sin, p[0] * rx * sin + p[1] * ry * cos];
  const [a, b] = [flat(from), flat(to)];
  const half = Math.hypot(...sub(b, a)) / 2;
  const grow = Math.max(1, half); // Too small a radius grows until it reaches.
  const off = Math.sqrt(Math.max(0, grow * grow - half * half)) * (large === sweep ? -1 : 1);
  const centre = along(mid(a, b, 0.5), [-(b[1] - a[1]) / (2 * half), (b[0] - a[0]) / (2 * half)], off);
  const first = Math.atan2(a[1] - centre[1], a[0] - centre[0]);
  let way = Math.atan2(b[1] - centre[1], b[0] - centre[0]) - first;
  if (sweep && way < 0) way += 2 * Math.PI;
  if (!sweep && way > 0) way -= 2 * Math.PI;
  const count = Math.ceil(Math.abs(way) / (Math.PI / 2) - 1e-3);
  const step = way / count;
  const reach = (4 / 3) * Math.tan(step / 4) * grow;
  return Array.from({length: count}, (_, i) => {
    const [u, v] = [first + i * step, first + (i + 1) * step];
    const at = angle => [centre[0] + grow * Math.cos(angle), centre[1] + grow * Math.sin(angle)];
    const curve = [along(at(u), [-Math.sin(u), Math.cos(u)], reach), along(at(v), [-Math.sin(v), Math.cos(v)], -reach), at(v)].map(back);
    if (i === count - 1) curve[2] = to;
    return curve;
  });
}

const COUNTS = {m: 2, l: 2, h: 1, v: 1, c: 6, a: 7, z: 0};

/** Reads the path commands that Astryx's icons use. */
export function read(d) {
  const contours = [];
  let at = [0, 0];
  let now;
  for (const [, letter, rest] of d.matchAll(/([a-z])([^a-z]*)/gi)) {
    const kind = letter.toLowerCase();
    const isBy = letter === kind;
    if (!(kind in COUNTS)) throw new Error(`No reading of ${letter} yet`);
    if (kind === 'z') {
      if (Math.hypot(...sub(now.start, at)) > 1e-3) now.curves.push([now.start]);
      now.isClosed = true;
      at = now.start;
      continue;
    }
    const numbers = [];
    // The flags of an arc may be run together with what comes next.
    const text = {left: rest.trim()};
    while (text.left) {
      const isFlag = kind === 'a' && [3, 4].includes(numbers.length % 7);
      const found = text.left.match(isFlag ? /^[01]/ : /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i)[0];
      numbers.push(+found);
      text.left = text.left.slice(found.length).replace(/^[\s,]+/, '');
    }
    for (let i = 0; i < numbers.length; i += COUNTS[kind]) {
      const n = numbers.slice(i, i + COUNTS[kind]);
      const from = at;
      const point = j => (isBy ? [from[0] + n[j], from[1] + n[j + 1]] : [n[j], n[j + 1]]);
      if (kind === 'm' && i === 0) {
        // A move that goes nowhere starts a line of its own, as it should.
        contours.push(now = {start: point(0), curves: [], isClosed: false});
        at = now.start;
        continue;
      }
      if (now.isClosed) contours.push(now = {start: at, curves: [], isClosed: false});
      if (kind === 'h') at = [isBy ? at[0] + n[0] : n[0], at[1]];
      else if (kind === 'v') at = [at[0], isBy ? at[1] + n[0] : n[0]];
      else at = point(COUNTS[kind] - 2);
      if (kind === 'c') now.curves.push([point(0), point(2), at]);
      else if (kind === 'a') now.curves.push(...arc(from, {rx: n[0], ry: n[1], rot: n[2], large: n[3], sweep: n[4]}, at));
      else now.curves.push([at]);
    }
  }
  return contours;
}

export const write = contours => contours.map(({start, curves, isClosed}) =>
  `M${start.join(' ')}${curves.map(c => (c.length > 1 ? 'C' : 'L') + c.flat().join(' ')).join('')}${isClosed ? 'Z' : ''}`).join('');

const eachCurve = morph => (contour, amount) => {
  let from = contour.start;
  return {...contour, curves: contour.curves.flatMap(curve => {
    const made = curve.length > 1 ? morph(from, curve, amount) : [curve];
    from = curve[curve.length - 1];
    return made;
  })};
};

export const MORPHS = {
  /** Cuts a curve into flats, each turning `degrees` from the last, that touch it where they meet it. */
  facet: eachCurve((from, [c1, c2, to], degrees) => {
    const total = Math.abs(turn(sub(c1, from), sub(c2, c1))) + Math.abs(turn(sub(c2, c1), sub(to, c2)));
    const count = Math.round((total * 180) / Math.PI / degrees);
    if (!count) return [[to]];
    const flats = [];
    let rest = [from, c1, c2, to];
    for (let left = count; left > 0; left--) {
      const [a, b, c, d] = rest;
      const t = 1 / left;
      const [ab, bc, cd] = [mid(a, b, t), mid(b, c, t), mid(c, d, t)];
      const [abc, bcd] = [mid(ab, bc, t), mid(bc, cd, t)];
      const end = mid(abc, bcd, t);
      const [out, into] = [sub(ab, a), sub(end, abc)];
      const across = cross(out, into);
      if (Math.abs(across) > 1e-6) flats.push([along(a, out, cross(sub(end, a), into) / across)]);
      rest = [end, bcd, cd, d];
    }
    return [...flats, [to]];
  }),
  /** Swells a curve toward the corner it goes round: a circle comes near a square with soft corners. */
  fuller: eachCurve((from, [c1, c2, to], amount) => [[along(from, sub(c1, from), amount), along(to, sub(c2, to), amount), to]]),
};

const endOf = ({start, curves}) => curves.at(-1)?.at(-1) ?? start;
const isNear = (a, b, gap = 0.02) => Math.hypot(...sub(a, b)) < gap;
export const isDot = ({start, curves}) => curves.length === 1 && isNear(start, curves[0].at(-1));

/** Makes one line of two where the second goes on from the end of the first, so the corner between is a corner. */
export function join(contours) {
  const joined = [];
  for (const contour of contours) {
    const last = joined.at(-1);
    if (last && !last.isClosed && !contour.isClosed && !isDot(contour) && isNear(endOf(last), contour.start)) last.curves.push(...contour.curves);
    else joined.push({...contour, curves: [...contour.curves]});
  }
  return joined;
}

/** Draws a straight end back by `by` where it lands on another line. */
export function tuck(contours, by) {
  const isOn = (p, contour) => {
    let from = contour.start;
    return contour.curves.some(curve => {
      const way = sub(curve.at(-1), from);
      const t = Math.max(0, Math.min(1, ((p[0] - from[0]) * way[0] + (p[1] - from[1]) * way[1]) / (way[0] ** 2 + way[1] ** 2 || 1)));
      const near = isNear(p, along(from, way, t));
      from = curve.at(-1);
      return near;
    });
  };
  const back = (p, next) => along(p, sub(next, p), by / Math.hypot(...sub(next, p)));
  return contours.map((contour, i) => {
    if (contour.isClosed || isDot(contour)) return contour;
    const others = contours.filter((_, j) => j !== i);
    const curves = [...contour.curves];
    let {start} = contour;
    const last = curves.length - 1;
    if (curves[0].length === 1 && others.some(o => isOn(start, o))) start = back(start, curves[0][0]);
    if (curves[last].length === 1 && others.some(o => isOn(endOf(contour), o))) curves[last] = [back(endOf(contour), last ? curves[last - 1].at(-1) : start)];
    return {...contour, start, curves};
  });
}

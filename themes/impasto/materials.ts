const SIZE = 420;

interface Painting {
  colors: string[];
  count: number;
  width: number;
  length: number;
  /** Lean of the hand, in degrees, and how far it wanders. */
  angle: number;
  wander: number;
  /** Opacity of the whole layer. Kept low: text sits on it. */
  strength: number;
  seed: number;
}

/**
 * Oil paint, stroke by stroke. A stroke is a flat band of colour with a dozen
 * bristle lines combed along it: light on the ridges, dark in the furrows, some
 * running dry before the end. Four such brushes are defined once and reused.
 * Strokes crossing an edge are repeated opposite, so the tile joins up.
 */
const painting = ({colors, count, width, length, angle, wander, strength, seed}: Painting) => {
  let state = seed;
  const next = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const n = (v: number) => v.toFixed(1).replace(/\.0$/, '');

  const brushes = [0, 1, 2, 3].map(id => {
    const bow = (next() - 0.5) * length * 0.22;
    const bristles = Math.round(width / 1.7);
    const lines = Array.from({length: bristles}, (_, i) => {
      const y = -width / 2 + ((i + 0.5) * width) / bristles;
      const start = next() * length * 0.06;
      const end = length * (0.8 + next() * 0.26);
      const isRidge = (i + id) % 2 === 0;
      return `<path d="M${n(start)} ${n(y)}q${n((end - start) / 2)} ${n(bow)} ${n(end - start)} 0" stroke="${isRidge ? '#fff' : '#000'}" stroke-opacity="${(0.1 + next() * 0.24).toFixed(2)}"/>`;
    }).join('');
    return (
      `<g id="b${id}" fill="none"><path d="M0 0q${n(length / 2)} ${n(bow)} ${n(length * 0.92)} 0" stroke="currentColor" stroke-width="${width}"/>` +
      `<g stroke-width="1.1">${lines}</g></g>`
    );
  });

  const dabs = Array.from({length: count}, () => {
    const lean = angle + (next() - 0.5) * wander;
    const size = 0.75 + next() * 0.5;
    const [x, y] = [next() * SIZE, next() * SIZE];
    const color = colors[Math.floor(next() * colors.length)];
    const id = Math.floor(next() * 4);
    const reach = length * size + width;
    return [-SIZE, 0, SIZE]
      .flatMap(ox => [-SIZE, 0, SIZE].map(oy => [x + ox, y + oy]))
      .filter(p => p.every(v => v > -reach && v < SIZE + reach))
      .map(
        ([px, py]) =>
          `<use href="#b${id}" color="${color}" transform="translate(${n(px)} ${n(py)}) rotate(${n(lean)}) scale(${size.toFixed(2)})"/>`,
      )
      .join('');
  }).join('');

  return `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}"><defs>${brushes.join('')}</defs><g opacity="${strength}">${dabs}</g></svg>`,
  ).replace(/'/g, '%27')}")`;
};

/** A studio wall: teal and sage, with rose and ochre let in. */
export const wall = painting({
  colors: ['#74908b', '#6b8f92', '#84907c', '#9a867e', '#94896c', '#71889a'],
  count: 190, width: 24, length: 92, angle: 64, wander: 46, strength: 0.5, seed: 11,
});

/** Lead white, brushed on broadly over canvas. */
export const primed = painting({
  colors: ['#808080', '#7b7b7b', '#868686'],
  count: 70, width: 44, length: 190, angle: 8, wander: 26, strength: 0.17, seed: 23,
});

/** One loaded stroke, close up. */
export const bristle = painting({
  colors: ['#808080', '#767676', '#8a8a8a'],
  count: 60, width: 34, length: 240, angle: 2, wander: 7, strength: 0.42, seed: 5,
});

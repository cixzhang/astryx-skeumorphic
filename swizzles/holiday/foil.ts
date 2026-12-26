import type {Frame, Shape} from 'astryx-skeuomorphic/scene';
import {isTaken} from './ribbons.js';

/** How far in from a card's edge the pressed line runs. */
export const FOIL_INSET = 7;

/**
 * Gold foil, as it looks at a place in the window. The room it mirrors stays
 * where it is while the page goes by, so its light and dark depend on where
 * the foil is on the screen, and on nothing else.
 */
export const FOIL = /* glsl */ `
uniform float u_windowTop;   // from the scene to the window, in pixels
uniform float u_windowHeight;
float streak(float t, float at, float tight) { return pow(.5 + .5 * cos(6.28318 * (t - at)), tight); }
vec3 foil(vec2 scene) {
  // Pressed by hand, it is never quite flat.
  float wave = .05 * (valueNoise(scene * .045) - .5) + .022 * (valueNoise(scene * .16 + 9.) - .5);
  float t = (scene.y + u_windowTop) / u_windowHeight + scene.x / 760. + wave;
  float bright = .2 + .85 * streak(t, .3, 9.) + .5 * streak(t, .62, 34.) + .3 * streak(t, .93, 16.);
  bright *= .96 + .08 * valueNoise(scene * vec2(3.1, 1.7));
  // A pale gold: at its darkest it is still brighter than any card it lies on.
  vec3 gold = mix(vec3(.56, .42, .2), vec3(.76, .57, .28), smoothstep(.1, .62, bright));
  return mix(gold, mix(vec3(1., .95, .8), vec3(1., .9, .66), u_night), smoothstep(.55, 1.25, bright));
}
`;

/**
 * The same foil for lettering. The words stay words: the metal is a background
 * cut to their shape. Each stop is dark enough on snow, or light enough on
 * evergreen, to read at every point of its travel.
 *
 * With more contrast or forced colours none of this applies and it is plain text.
 */
const PERIOD = 760;
export const FOIL_CSS = `
@media screen and (forced-colors: none) {
  @media not (prefers-contrast: more) {
    [data-astryx-theme="holiday"] [data-skeu-scene] .astryx-heading[data-level="1"] {
      background: linear-gradient(97deg,
        light-dark(#7a5517, #c99f52) 0%, light-dark(#4b310a, #a67d36) 9%, light-dark(#6f4c13, #cda559) 19%,
        light-dark(#8f6821, #fff0c9) 29%, light-dark(#936b24, #fff6dc) 32%, light-dark(#8a6420, #ecca86) 38%,
        light-dark(#573a0d, #ad843c) 50%, light-dark(#68460f, #c0964a) 58%, light-dark(#8e6722, #f8e0a8) 62%,
        light-dark(#5e3f0e, #b48b42) 67%, light-dark(#472e09, #a27932) 80%, light-dark(#7a5517, #c99f52) 100%
      ) var(--skeu-foil-at, 0px) 0 / ${PERIOD}px 100% repeat-x;
      -webkit-background-clip: text;
      background-clip: text;
      -webkit-text-fill-color: transparent;
      /* Pressed in: the paper's lower lip catches the light. */
      filter: drop-shadow(0 1px 0 light-dark(#ffffffd9, #00000080));
    }
    [data-astryx-theme="holiday"] [data-skeu-scene] .astryx-heading[data-level="1"]::selection {
      -webkit-text-fill-color: currentColor;
    }
  }
}
`;

/** Puts the light on the foil lettering where the window has it. */
export function lightTitles(root: ParentNode, isStill: boolean) {
  for (const title of root.querySelectorAll<HTMLElement>('.astryx-heading[data-level="1"]')) {
    const y = isStill ? 0 : title.getBoundingClientRect().top;
    const at = `${(-(y / innerHeight) * PERIOD).toFixed(1)}px`;
    if (title.style.getPropertyValue('--skeu-foil-at') !== at) title.style.setProperty('--skeu-foil-at', at);
  }
}

export interface Stamped {
  /** Where the sprig's stem starts, or null where there is no room for one. */
  sprig: {x: number; y: number; way: number} | null;
}

/** Which parts are stamped. The theme decides, with `--skeu-foil` on a card. */
export function createFoil() {
  let found = new Map<Element, Stamped>();
  let foundFor = '';
  let windowTop = 0;
  let seenFrom = '';

  return {
    find: (shape: Shape) => found.get(shape.el) ?? null,
    windowTop: () => windowTop,

    /** Returns true if the foil has moved in the window since last time. */
    update(frame: Frame, root: HTMLElement): boolean {
      // Held still, it is lit as it would be with the page at its top.
      windowTop = frame.reducesMotion ? 0 : root.getBoundingClientRect().top;
      const sheets = frame.shapes.filter(({kind}) => kind === 'sheet');
      const layout = [frame.sceneWidth, frame.sceneHeight, ...sheets.map(({id, x, y, width, height}) => [id, x, y, width, height].join())].join(';');
      if (layout !== foundFor) {
        foundFor = layout;
        found = new Map();
        for (const shape of sheets) {
          const style = getComputedStyle(shape.el);
          if (!parseFloat(style.getPropertyValue('--skeu-foil'))) continue;
          const isLeft = style.direction === 'rtl';
          const x = isLeft ? shape.x + 17 : shape.x + shape.width - 17;
          const y = shape.y + 21;
          const box = shape.el.getBoundingClientRect();
          const [left, top] = [box.left - shape.x, box.top - shape.y];
          const near = isLeft ? x - 2 : x - 50;
          const isClear = shape.width > 150 && shape.height > 80 && !isTaken(shape.el, left + near, top + y - 4, left + near + 52, top + y + 42, shape.el);
          found.set(shape.el, {sprig: isClear ? {x, y, way: isLeft ? 1 : -1} : null});
        }
      }
      lightTitles(root, frame.reducesMotion);
      const from = [windowTop, innerHeight].join();
      const hasMoved = from !== seenFrom && (found.size > 0 || frame.shapes.some(({kind}) => kind === 'knob'));
      seenFrom = from;
      return hasMoved;
    },
  };
}

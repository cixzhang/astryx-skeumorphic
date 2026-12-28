/** How far in from a card's edge the pressed line runs. */
export const FOIL_INSET = 7;
/**
 * Gold foil, as it looks at a place in the window. The room it mirrors stays
 * where it is while the page goes by, so its light and dark depend on where
 * the foil is on the screen, and on nothing else.
 */
export const METAL = /* glsl */ `
float run = 0.; // how far the room has gone by, for foil that moves
float streak(float t, float at, float tight) { return pow(.5 + .5 * cos(6.28318 * (t - at)), tight); }
vec3 foil(vec2 scene) {
  // Pressed by hand, it is never quite flat.
  float wave = .05 * (valueNoise(scene * .045) - .5) + .022 * (valueNoise(scene * .16 + 9.) - .5);
  float t = (scene.y + u_windowTop) / u_windowHeight + (scene.x + u_windowLeft) / 760. - run + wave;
  float bright = .2 + .85 * streak(t, .3, 9.) + .5 * streak(t, .62, 34.) + .3 * streak(t, .93, 16.);
  bright *= .96 + .08 * valueNoise(scene * vec2(3.1, 1.7));
  // A pale gold: at its darkest it is still brighter than any card it lies on.
  vec3 gold = mix(vec3(.56, .42, .2), vec3(.76, .57, .28), smoothstep(.1, .62, bright));
  return mix(gold, mix(vec3(1., .95, .8), vec3(1., .9, .66), u_night), smoothstep(.55, 1.25, bright));
}
/** Gold that mirrors something this bright. Its darks are deep and red, its lights nearly white. */
vec3 goldAt(float bright) {
  vec3 c = mix(vec3(.075, .032, .008), vec3(.42, .22, .05), smoothstep(0., .34, bright));
  c = mix(c, vec3(.84, .56, .19), smoothstep(.28, .68, bright));
  return mix(c, vec3(1.02, .92, .68), smoothstep(.68, 1.3, bright));
}
/**
 * How bright the room is where gold that faces n looks. Level, it looks straight
 * up, at light that goes by as the page scrolls. Tipped, it finds the window
 * above, the dark far wall, and what the floor sends back. That it changes so
 * fast round an edge is what makes it metal.
 */
float mirrored(vec2 scene, vec3 n) {
  float t = (scene.y + u_windowTop) / u_windowHeight + (scene.x + u_windowLeft) / 760. - run;
  float level = .56 + .42 * streak(t, .3, 7.) + .26 * streak(t, .62, 26.) + .16 * streak(t, .93, 12.);
  vec2 r = 2. * n.z * n.xy;
  float up = -dot(r, vec2(.5, .86));
  float round = .30 + .42 * smoothstep(-.1, .8, up)
    + .85 * exp(-pow((up - .6) / .2, 2.)) - .30 * exp(-pow((up + .45) / .22, 2.)) + .34 * exp(-pow((up + .9) / .16, 2.));
  return mix(level, round, smoothstep(.12, .62, length(r)));
}
/** Which way foil leans that was smoothed down by hand. */
vec2 crumpled(vec2 p) {
  const vec2 e = vec2(1., 0.);
  vec2 q = p * vec2(.07, .10);
  float h = valueNoise(q), k = valueNoise(p * .21 + 5.);
  return vec2(valueNoise(q + e * .1) - h, valueNoise(q + e.yx * .1) - h) * 5. + vec2(valueNoise(p * .21 + 5. + e * .2) - k, valueNoise(p * .21 + 5. + e.yx * .2) - k) * 1.5;
}
`;
/** With what `room` sets for it. A shader for icons has those already. */
export const FOIL = /* glsl */ `
uniform float u_windowLeft, u_windowTop; // from the scene to the window, in pixels
uniform float u_windowHeight;
${METAL}`;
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
    [data-astryx-theme="holiday"] [data-_skeu-scene] .astryx-heading[data-level="1"] {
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
    [data-astryx-theme="holiday"] [data-_skeu-scene] .astryx-heading[data-level="1"]::selection {
      -webkit-text-fill-color: currentColor;
    }
  }
}
`;
/** Gold the page draws itself: lettering, the rims of avatars, and the band on the spinner's bauble. */
const GILDED = '.astryx-heading[data-level="1"], .astryx-avatar-fallback, .astryx-avatar-group-overflow, .astryx-spinner';
/** Puts the light on that gold where the window has it, in step with what the scene draws. */
function lightGilded(root, { reducesMotion, windowHeight }, lit) {
    for (const el of root.querySelectorAll(GILDED)) {
        lit.add(el);
        const { left, top } = el.getBoundingClientRect();
        const at = `${(-((reducesMotion ? 0 : top / windowHeight) * PERIOD + left)).toFixed(1)}px`;
        if (el.style.getPropertyValue('--skeu-foil-at') !== at)
            el.style.setProperty('--skeu-foil-at', at);
    }
}
/** Which parts are stamped. The theme decides, with `--skeu-foil` on a card. */
export function createFoil() {
    let found = new Set();
    let foundFor = '';
    const lit = new Set();
    /** From each shape's place in the scene to its place in the window. */
    let places = new Map();
    let seenFrom = '';
    let windowHeight = 1;
    return {
        has: (shape) => found.has(shape.el),
        /** Where the room is, for the foil on this shape. */
        room(shape) {
            const [u_windowLeft, u_windowTop] = places.get(shape) ?? [0, 0];
            return { u_windowLeft, u_windowTop, u_windowHeight: windowHeight };
        },
        /** Returns true if the foil has moved in the window since last time. */
        update(frame) {
            windowHeight = frame.windowHeight;
            // Held still, it is lit as it would be at the top of the window.
            places = new Map(frame.shapes.map(shape => [shape, frame.reducesMotion ? [0, 0] : shape.place]));
            const sheets = frame.shapes.filter(({ kind, target }) => kind === 'sheet' && target !== 'chip');
            const layout = [frame.sceneWidth, frame.sceneHeight, ...sheets.map(({ id, x, y, width, height }) => [id, x, y, width, height].join())].join(';');
            if (layout !== foundFor) {
                foundFor = layout;
                found = new Set(sheets.filter(({ el }) => parseFloat(getComputedStyle(el).getPropertyValue('--skeu-foil'))).map(({ el }) => el));
            }
            for (const el of lit)
                if (!el.isConnected)
                    lit.delete(el);
            for (const { el } of frame.roots)
                lightGilded(el, frame, lit);
            const from = [...frame.place, windowHeight].join();
            const hasMoved = from !== seenFrom;
            seenFrom = from;
            return hasMoved;
        },
        dispose: () => lit.forEach(el => el.style.removeProperty('--skeu-foil-at')),
    };
}

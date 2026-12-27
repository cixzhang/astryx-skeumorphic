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
/** Gold the page draws itself: lettering, the rims of avatars, and the band on the spinner's bauble. */
const GILDED = '.astryx-heading[data-level="1"], .astryx-avatar-fallback, .astryx-avatar-group-overflow, .astryx-spinner';
/** Puts the light on that gold where the window has it, in step with what the scene draws. */
function lightGilded(root, isStill, lit) {
    for (const el of root.querySelectorAll(GILDED)) {
        lit.add(el);
        const { left, top } = el.getBoundingClientRect();
        const at = `${(-((isStill ? 0 : top / innerHeight) * PERIOD + left)).toFixed(1)}px`;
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
    return {
        has: (shape) => found.has(shape.el),
        /** Where the room is, for the foil on this shape. */
        room(shape) {
            const [u_windowLeft, u_windowTop] = places.get(shape) ?? [0, 0];
            return { u_windowLeft, u_windowTop, u_windowHeight: innerHeight };
        },
        /** Returns true if the foil has moved in the window since last time. */
        update(frame, root) {
            // Dialogs and cards of their own are drawn on a canvas that is nowhere in
            // the page. Each of those says for itself where it is.
            const page = root.isConnected ? root.getBoundingClientRect() : null;
            let place = [page?.left ?? 0, page?.top ?? 0];
            places = new Map();
            const layers = [];
            for (const shape of frame.shapes) {
                if (shape.el.dataset.skeuScene === 'layer') {
                    const box = shape.el.getBoundingClientRect();
                    place = [box.left - shape.x, box.top - shape.y];
                    layers.push(shape.el);
                }
                // Held still, it is lit as it would be at the top of the window.
                places.set(shape, frame.reducesMotion ? [0, 0] : place);
            }
            const sheets = frame.shapes.filter(({ kind }) => kind === 'sheet');
            const layout = [frame.sceneWidth, frame.sceneHeight, ...sheets.map(({ id, x, y, width, height }) => [id, x, y, width, height].join())].join(';');
            if (layout !== foundFor) {
                foundFor = layout;
                found = new Set(sheets.filter(({ el }) => parseFloat(getComputedStyle(el).getPropertyValue('--skeu-foil'))).map(({ el }) => el));
            }
            for (const el of lit)
                if (!el.isConnected)
                    lit.delete(el);
            for (const part of page ? [root] : layers)
                lightGilded(part, frame.reducesMotion, lit);
            const from = [page?.left, page?.top, innerHeight].join();
            const hasMoved = from !== seenFrom;
            seenFrom = from;
            return hasMoved;
        },
        dispose: () => lit.forEach(el => el.style.removeProperty('--skeu-foil-at')),
    };
}

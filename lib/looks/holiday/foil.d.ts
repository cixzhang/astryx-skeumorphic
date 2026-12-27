import type { Frame, Shape } from 'astryx-skeuomorphic/scene';
/** How far in from a card's edge the pressed line runs. */
export declare const FOIL_INSET = 7;
/**
 * Gold foil, as it looks at a place in the window. The room it mirrors stays
 * where it is while the page goes by, so its light and dark depend on where
 * the foil is on the screen, and on nothing else.
 */
export declare const METAL = "\nfloat run = 0.; // how far the room has gone by, for foil that moves\nfloat streak(float t, float at, float tight) { return pow(.5 + .5 * cos(6.28318 * (t - at)), tight); }\nvec3 foil(vec2 scene) {\n  // Pressed by hand, it is never quite flat.\n  float wave = .05 * (valueNoise(scene * .045) - .5) + .022 * (valueNoise(scene * .16 + 9.) - .5);\n  float t = (scene.y + u_windowTop) / u_windowHeight + (scene.x + u_windowLeft) / 760. - run + wave;\n  float bright = .2 + .85 * streak(t, .3, 9.) + .5 * streak(t, .62, 34.) + .3 * streak(t, .93, 16.);\n  bright *= .96 + .08 * valueNoise(scene * vec2(3.1, 1.7));\n  // A pale gold: at its darkest it is still brighter than any card it lies on.\n  vec3 gold = mix(vec3(.56, .42, .2), vec3(.76, .57, .28), smoothstep(.1, .62, bright));\n  return mix(gold, mix(vec3(1., .95, .8), vec3(1., .9, .66), u_night), smoothstep(.55, 1.25, bright));\n}\n";
/** With what `room` sets for it. A shader for icons has those already. */
export declare const FOIL = "\nuniform float u_windowLeft, u_windowTop; // from the scene to the window, in pixels\nuniform float u_windowHeight;\n\nfloat run = 0.; // how far the room has gone by, for foil that moves\nfloat streak(float t, float at, float tight) { return pow(.5 + .5 * cos(6.28318 * (t - at)), tight); }\nvec3 foil(vec2 scene) {\n  // Pressed by hand, it is never quite flat.\n  float wave = .05 * (valueNoise(scene * .045) - .5) + .022 * (valueNoise(scene * .16 + 9.) - .5);\n  float t = (scene.y + u_windowTop) / u_windowHeight + (scene.x + u_windowLeft) / 760. - run + wave;\n  float bright = .2 + .85 * streak(t, .3, 9.) + .5 * streak(t, .62, 34.) + .3 * streak(t, .93, 16.);\n  bright *= .96 + .08 * valueNoise(scene * vec2(3.1, 1.7));\n  // A pale gold: at its darkest it is still brighter than any card it lies on.\n  vec3 gold = mix(vec3(.56, .42, .2), vec3(.76, .57, .28), smoothstep(.1, .62, bright));\n  return mix(gold, mix(vec3(1., .95, .8), vec3(1., .9, .66), u_night), smoothstep(.55, 1.25, bright));\n}\n";
export declare const FOIL_CSS = "\n@media screen and (forced-colors: none) {\n  @media not (prefers-contrast: more) {\n    [data-astryx-theme=\"holiday\"] [data-skeu-scene] .astryx-heading[data-level=\"1\"] {\n      background: linear-gradient(97deg,\n        light-dark(#7a5517, #c99f52) 0%, light-dark(#4b310a, #a67d36) 9%, light-dark(#6f4c13, #cda559) 19%,\n        light-dark(#8f6821, #fff0c9) 29%, light-dark(#936b24, #fff6dc) 32%, light-dark(#8a6420, #ecca86) 38%,\n        light-dark(#573a0d, #ad843c) 50%, light-dark(#68460f, #c0964a) 58%, light-dark(#8e6722, #f8e0a8) 62%,\n        light-dark(#5e3f0e, #b48b42) 67%, light-dark(#472e09, #a27932) 80%, light-dark(#7a5517, #c99f52) 100%\n      ) var(--skeu-foil-at, 0px) 0 / 760px 100% repeat-x;\n      -webkit-background-clip: text;\n      background-clip: text;\n      -webkit-text-fill-color: transparent;\n      /* Pressed in: the paper's lower lip catches the light. */\n      filter: drop-shadow(0 1px 0 light-dark(#ffffffd9, #00000080));\n    }\n    [data-astryx-theme=\"holiday\"] [data-skeu-scene] .astryx-heading[data-level=\"1\"]::selection {\n      -webkit-text-fill-color: currentColor;\n    }\n  }\n}\n";
/** Which parts are stamped. The theme decides, with `--skeu-foil` on a card. */
export declare function createFoil(): {
    has: (shape: Shape) => boolean;
    /** Where the room is, for the foil on this shape. */
    room(shape: Shape): {
        u_windowLeft: number;
        u_windowTop: number;
        u_windowHeight: number;
    };
    /** Returns true if the foil has moved in the window since last time. */
    update(frame: Frame, root: HTMLElement): boolean;
    dispose: () => void;
};

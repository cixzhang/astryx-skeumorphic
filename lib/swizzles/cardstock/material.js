import { SHAPE_UNIFORMS } from 'astryx-skeumorphic/scene';
import { LIGHT } from './light.js';
import { createStickers } from './stickers.js';
/** How far each kind of key stands above the surface, in CSS pixels. */
const HEIGHTS = { button: 3, 'toggle-button': 3, 'kbd-key': 2, 'segmented-control-item': 1.2 };
/** Smooth, heavy, matte stock. Nothing is drawn but light, thickness and shade. */
export const paper = kit => {
    const { gl, program, bindScreen, drawView, drawShape } = kit;
    const ground = program(/* glsl */ `
    ${LIGHT}
    uniform vec3 u_ground;
    uniform float u_dark;
    in vec2 v_scene;
    out vec4 color;
    void main() {
      vec3 c = u_ground * daylight(v_scene, u_dark);
      // The page rolls down into the spine at its left edge.
      float narrow = clamp(u_sceneWidth / 1100., .45, 1.);
      float x = v_scene.x / narrow;
      float roll = .045 * exp(-x / 8.) + .026 * exp(-x / 40.);
      c *= 1. - roll * mix(vec3(.9, 1., 1.12), vec3(3.), u_dark);
      color = vec4(c + dither(v_scene), 1.);
    }`);
    const sheet = program(/* glsl */ `
    ${SHAPE_UNIFORMS}
    ${LIGHT}
    out vec4 color;
    float box(vec2 shift) { return roundedBox(v_local - shift, u_half, u_radii); }
    void main() {
      vec2 fall = away(v_scene, u_dark);
      // One lower corner has relaxed a little off the page; which one is the
      // card's own. The shadow is loose there and tight everywhere else.
      float side = fract(u_id * .381) < .36 ? -1. : 1.;
      vec2 corner = u_half * vec2(side, 1.);
      float curl = exp(-length(v_local - corner) / 75.) * (1. - u_on);
      float lift = (1. + .9 * curl + .8 * u_hover) * (1. - .8 * max(u_press, u_on));

      float d = box(vec2(0.));
      float px = .5 / u_dpr;
      float inside = smoothstep(px, -px, d);
      // Most of a card is plain face, with every edge out of reach.
      if (d < -12. && u_color.a > .99) {
        vec3 plain = u_color.rgb * daylight(v_scene, u_dark) * (1. - .022 * curl * (1. + u_dark));
        color = vec4(plain + dither(v_scene), 1.) * u_opacity;
        return;
      }

      // Layers of the same soft light: touching, near and far.
      float touching = softShadow(box(fall * .9 * lift), 1.6 + 1.2 * curl) * .2;
      float near = softShadow(box(fall * 3.6 * lift), 7. * lift) * .1;
      float far = softShadow(box(fall * 12. * lift), 26. * lift) * .085;
      float around = softShadow(d, 5.) * .055;
      float shade = 1. - (1. - touching) * (1. - near) * (1. - far) * (1. - around);
      shade = mix(shade, min(shade * 2.1, .8), u_dark);
      vec4 paint = vec4(UMBER * mix(1., .1, u_dark), 1.) * shade;

      // The cut edge: the thickness of the board, seen where it faces us.
      vec2 thick = fall * 1.5;
      float wall = smoothstep(px, -px, min(box(thick), box(thick * .5)));
      vec3 lit = daylight(v_scene, u_dark);
      vec3 core = u_color.rgb * mix(vec3(.885, .865, .835), vec3(.62), u_dark) * lit;
      paint = lay(paint, core, wall);

      vec3 face = u_color.rgb * lit;
      // It bends toward the light as it lifts, and rounds off at the very edge.
      face *= 1. - .022 * curl * (1. + u_dark);
      vec2 n = roundedBoxNormal(v_local, u_half, u_radii);
      float rim = smoothstep(-1.8, 0., d) * dot(n, -fall);
      face *= 1. + rim * mix(.022, .16, u_dark);

      // Chosen: pressed into the page, with an inked line printed round it.
      float sunk = softShadow(-box(fall * 1.6), 4.) * u_on;
      face *= 1. - sunk * .09;
      paint = lay(paint, face, inside * u_color.a);
      paint = lay(paint, u_accent * lit, smoothstep(1. + px, 1. - px, abs(d + 6.)) * u_on * .8);
      color = paint * u_opacity;
      color.rgb += dither(v_scene) * color.a;
    }`.replace('uniform float u_sceneWidth;', 'uniform float u_sceneWidth;\nuniform vec3 u_accent;'));
    const key = program(/* glsl */ `
    ${SHAPE_UNIFORMS}
    ${LIGHT}
    uniform float u_height; // what is left of its travel, in pixels
    uniform float u_full;
    out vec4 color;
    // Keys joined in a row are one board: a square side has a neighbour, so
    // there it has no edge to round off and no shadow to cast.
    bool hasLeft() { return u_radii.x + u_radii.w < .5; }
    bool hasRight() { return u_radii.y + u_radii.z < .5; }
    float box(vec2 shift) {
      vec2 p = v_local - shift;
      if (hasLeft()) p.x = max(p.x, 0.);
      if (hasRight()) p.x = min(p.x, 0.);
      return roundedBox(p, u_half, u_radii);
    }
    void main() {
      vec2 fall = away(v_scene, u_dark);
      float up = max(u_height, 0.);
      float px = .5 / u_dpr;
      float down = u_press * (1. - u_disabled);
      float d = box(vec2(0.));
      // The foot stays where it is while the face comes down to it.
      vec2 foot = vec2(0., up);
      float df = box(foot);
      float raised = up / max(u_full, .01);

      float touching = softShadow(box(foot + fall * .7), 1.5) * .3;
      float near = softShadow(box(foot + fall * (.6 + up)), 1.5 + 2.2 * up) * .17 * raised;
      float far = softShadow(box(foot + fall * 2.8 * up), 3. + 4.5 * up) * .1 * raised;
      float shade = 1. - (1. - touching) * (1. - near) * (1. - far);
      shade *= 1. - .75 * u_disabled;
      shade = mix(shade, min(shade * 1.9, .85), u_dark);
      vec4 paint = vec4(UMBER * mix(1., .1, u_dark), 1.) * shade;

      vec3 lit = daylight(v_scene, u_dark);
      vec3 board = u_color.rgb * lit;
      // Dyed right through, so the side is the face's colour in less light,
      // least of all where it meets the page.
      float wall = smoothstep(px, -px, min(df, box(foot * .5)));
      float depth = clamp((v_local.y - (u_half.y - 1.)) / max(up, 1.), 0., 1.);
      paint = lay(paint, board * mix(vec3(.86, .845, .82), vec3(.74, .72, .69), depth * depth) * mix(1., .72, u_dark), wall);

      vec2 q = vec2((hasLeft() && v_local.x < 0.) || (hasRight() && v_local.x > 0.) ? 0. : v_local.x, v_local.y);
      vec2 n = roundedBoxNormal(q, u_half, u_radii);
      float bevel = smoothstep(-3.6, .3, d);
      float slope = bevel * bevel * dot(n, -fall);
      float tall = v_local.y / u_half.y;
      vec3 face = board * (1. - .012 * tall + .012 * u_hover);
      face += (slope > 0. ? vec3(.075) : vec3(.105, .11, .12) * board * 1.15) * slope * (1. - .7 * down);
      // Down, the page around it stands a little proud and shades it.
      float sunk = softShadow(-box(fall * 2.4), 4.5);
      face *= 1. - down * (.045 + .13 * sunk);
      paint = lay(paint, face, smoothstep(px, -px, d) * u_color.a);
      // Scored, not cut: a soft crease where two of them meet.
      float seam = min(hasLeft() ? v_local.x + u_half.x : 9., hasRight() ? u_half.x - v_local.x : 9.);
      paint.rgb *= 1. - .09 * exp(-seam * seam * .9) * paint.a;
      paint *= step(0., seam);
      color = paint * u_opacity;
      color.rgb += dither(v_scene) * color.a;
    }`);
    const well = program(/* glsl */ `
    ${SHAPE_UNIFORMS}
    ${LIGHT}
    out vec4 color;
    float box(vec2 shift) { return roundedBox(v_local - shift, u_half, u_radii); }
    void main() {
      vec2 fall = away(v_scene, u_dark);
      float d = box(vec2(0.));
      float soft = min(3.4, min(u_half.x, u_half.y) * .45);
      vec3 lit = daylight(v_scene, u_dark);
      if (d < -14.) {
        color = vec4(u_color.rgb * lit + dither(v_scene), 1.) * u_color.a * u_opacity;
        return;
      }
      vec2 n = roundedBoxNormal(v_local, u_half, u_radii);

      // Paper pushed down by a blunt tool: no edge, only a shoulder. Inked
      // ones were printed as they were pressed, so their colour does stop.
      float ink = u_on * step(.5, u_inks);
      float px = .5 / u_dpr;
      float floorAt = mix(smoothstep(.9, -soft, d), smoothstep(px, -px, d), ink);
      vec4 paint = lay(vec4(0.), u_color.rgb * lit, floorAt * u_color.a);

      float at = (d + soft * .32) / (soft * .62);
      float shoulder = exp(-at * at) * dot(n, fall);
      // The near wall is in shade; the far one catches the light.
      float dim = max(-shoulder, 0.) * mix(.14, .5, u_dark) * mix(1., 1.35, ink);
      float inner = softShadow(-box(fall * soft * .75), soft * 1.5) * smoothstep(1., -1., d) * mix(.055, .22, u_dark);
      float edge = exp(-d * d * .8) * mix(.075, .12, u_dark);
      paint = lay(paint, UMBER * mix(1., .1, u_dark), 1. - (1. - dim) * (1. - inner) * (1. - edge));
      float bright = max(shoulder, 0.) * mix(.6, .1, u_dark) * mix(1., .35, ink);
      paint = lay(paint, mix(vec3(1.), vec3(1., .9, .76), u_dark), bright);
      color = paint * u_opacity;
      color.rgb += dither(v_scene) * color.a;
    }`.replace('uniform float u_sceneWidth;', 'uniform float u_sceneWidth;\nuniform float u_inks;'));
    // Matte ink, or a strip of dyed paper laid in the groove.
    const fill = program(/* glsl */ `
    ${SHAPE_UNIFORMS}
    ${LIGHT}
    uniform vec3 u_well;
    out vec4 color;
    void main() {
      vec2 fall = away(v_scene, u_dark);
      float d = roundedBox(v_local, u_half, u_radii);
      float px = .5 / u_dpr;
      float shade = softShadow(roundedBox(v_local - fall * .8, u_half, u_radii), 1.6) * mix(.2, .5, u_dark);
      vec4 paint = vec4(UMBER * mix(1., .1, u_dark), 1.) * shade;
      vec3 ink = mix(u_color.rgb, u_well, mix(.25, .26, u_dark));
      vec2 n = roundedBoxNormal(v_local, u_half, u_radii);
      ink *= 1. - smoothstep(-2.5, 0., d) * dot(n, fall) * .07;
      paint = lay(paint, ink * daylight(v_scene, u_dark), smoothstep(px, -px, d));
      color = paint * u_opacity;
    }`);
    // A thick disc punched from the same board, its face very slightly domed.
    const knob = program(/* glsl */ `
    ${SHAPE_UNIFORMS}
    ${LIGHT}
    out vec4 color;
    float disc(vec2 shift) { return roundedBox(v_local - shift, u_half, u_radii); }
    void main() {
      vec2 fall = away(v_scene, u_dark);
      float px = .5 / u_dpr;
      float d = disc(vec2(0.));
      vec2 foot = vec2(0., 1.);
      float held = u_press;
      float touching = softShadow(disc(foot + fall * .8), 1.8) * .3;
      float near = softShadow(disc(foot + fall * 2.6), 4.5) * .2;
      float far = softShadow(disc(foot + fall * mix(6., 4., held)), 11.) * .15;
      float shade = 1. - (1. - touching) * (1. - near) * (1. - far);
      shade = mix(shade, min(shade * 1.8, .8), u_dark);
      vec4 paint = vec4(UMBER * mix(1., .1, u_dark), 1.) * shade;
      vec3 board = u_color.rgb * daylight(v_scene, u_dark);
      paint = lay(paint, board * mix(vec3(.84, .82, .79), vec3(.62, .6, .57), u_dark), smoothstep(px, -px, min(disc(foot), disc(foot * .5))));
      vec2 q = v_local / max(u_half.x, 1.);
      vec2 n = roundedBoxNormal(v_local, u_half, u_radii);
      float bevel = smoothstep(-3., .3, d);
      vec3 face = board * (1. - .035 * dot(q, fall) - bevel * bevel * dot(n, fall) * .09 - .03 * held);
      paint = lay(paint, face, smoothstep(px, -px, d));
      color = paint * u_opacity;
    }`);
    const stickers = createStickers(kit);
    const INKED = new Set(['switch', 'checkbox-indicator', 'radio-indicator']);
    /** What is left of a key's travel, read from the transform that moves it. */
    const heightOf = (shape) => {
        const full = HEIGHTS[shape.target] ?? 2;
        if (shape.isDisabled)
            return 0.6;
        if (full < 3)
            return full * (1 - 0.7 * shape.press);
        const { transform } = getComputedStyle(shape.el);
        return transform === 'none' ? full : full - new DOMMatrix(transform).m42;
    };
    const draw = (frame) => {
        bindScreen();
        gl.disable(gl.BLEND);
        const accent = frame.token('--color-accent').slice(0, 3);
        const wellColor = frame.token('--skeu-well').slice(0, 3);
        for (const each of [ground, sheet, key, well, fill, knob])
            each.set({ u_sceneWidth: frame.sceneWidth });
        ground.set({ u_ground: frame.ground.slice(0, 3) });
        drawView(ground, frame);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        sheet.set({ u_accent: accent });
        fill.set({ u_well: wellColor });
        for (const shape of frame.shapes) {
            if (shape.kind === 'sheet')
                drawShape(sheet, frame, shape, 96);
            else if (shape.kind === 'well') {
                well.set({ u_inks: INKED.has(shape.target) });
                drawShape(well, frame, shape, 4);
            }
            else if (shape.kind === 'fill') {
                // A slider's own fill is a hairline; here it lies as wide as its groove.
                const isSlider = shape.target === 'slider-fill';
                const height = isSlider ? shape.height + 3 : shape.height - 2;
                const box = { ...shape, y: shape.y + (shape.height - height) / 2, height, x: shape.x + 1, width: Math.max(0, shape.width - 2) };
                const r = Math.min(height, box.width) / 2;
                if (r > 0)
                    drawShape(fill, frame, { ...box, radii: [r, r, r, r] }, 5);
            }
            else if (shape.kind === 'key') {
                key.set({ u_height: heightOf(shape), u_full: HEIGHTS[shape.target] ?? 2 });
                drawShape(key, frame, shape, 40);
            }
            else
                drawShape(knob, frame, shape, 32);
        }
        stickers.draw(frame);
        return false;
    };
    return { draw, dispose: stickers.dispose };
};

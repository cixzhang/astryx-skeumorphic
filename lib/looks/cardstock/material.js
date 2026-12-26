import { SHAPE_UNIFORMS } from 'astryx-skeuomorphic/scene';
import { LIGHT } from './light.js';
import { KEY, SHEET } from './shaders.js';
import { BY_TINT, createStickers, firstWords } from './stickers.js';
/** How far each kind of key stands above the surface, in CSS pixels. */
const HEIGHTS = { button: 2, 'toggle-button': 2, 'kbd-key': 1, 'segmented-control-item': 1 };
/**
 * One smooth paper, cut and layered. Nothing is drawn but the light on it, the
 * thickness of a cut and the shade a sheet throws on the one below.
 */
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
      color = vec4(c + dither(v_scene), 1.);
    }`);
    const sheet = program(SHEET);
    const key = program(KEY);
    // A window cut through the top sheet, onto the same paper one layer down.
    const well = program(/* glsl */ `
    ${SHAPE_UNIFORMS}
    ${LIGHT}
    uniform vec3 u_accent;
    uniform float u_ring;
    out vec4 color;
    float box(vec2 shift) { return roundedBox(v_local - shift, u_half, u_radii); }
    void main() {
      vec2 fall = away(v_scene, u_dark);
      float px = .5 / u_dpr;
      float d = box(vec2(0.));
      float inside = smoothstep(px, -px, d);
      vec3 below = u_color.rgb * daylight(v_scene, u_dark) * mix(mix(vec3(.985, .984, .983), vec3(.77, .765, .76), u_dark), vec3(1.), u_on);
      if (d < -16.) {
        color = vec4(below + dither(v_scene), 1.) * u_color.a * u_opacity;
        return;
      }
      vec2 n = roundedBoxNormal(v_local, u_half, u_radii);
      // How deep the cut is: less for a slot than for a tray.
      float deep = clamp(min(u_half.x, u_half.y) * .25, 1.1, 1.5);

      vec4 paint = lay(vec4(0.), below, inside);
      // The top sheet's shade falls in from the side the light comes from.
      float tight = softShadow(-box(fall * deep), 1.3) * .17;
      float loose = softShadow(-box(fall * deep * 1.8), deep * 2.4) * .06;
      float shade = 1. - (1. - tight) * (1. - loose);
      shade = mix(shade, min(shade * 2.4, .8), u_dark) * inside;
      paint = lay(paint, SHADE * mix(1., .1, u_dark), shade);
      // Across from it the thickness of the cut faces the light.
      float wall = inside * smoothstep(-1.25 - px, -1.25 + px, d) * smoothstep(.0, .5, dot(n, fall));
      paint = lay(paint, mix(vec3(1.), u_color.rgb * 1.5, u_dark), wall * mix(.85, .55, u_dark));
      // And the edge itself, all the way round, hair thin.
      float line = exp(-d * d * 3.5) * mix(.17, .4, u_dark);
      paint = lay(paint, SHADE * mix(1., .1, u_dark), line);
      paint = lay(paint, u_accent, smoothstep(.5 + px, .5 - px, abs(d + .5)) * u_ring);
      color = paint * u_opacity;
      color.rgb += dither(v_scene) * color.a;
    }`);
    // The edge of a sheet, running its full width and rising round a folder tab.
    const tabs = program(/* glsl */ `
    ${LIGHT}
    uniform vec4 u_tab;   // left, top, right, bottom of the open tab
    uniform float u_radius, u_dark, u_dpr;
    uniform vec3 u_paper;
    uniform vec4 u_card;  // middle and half size of the card it stands on
    uniform vec4 u_cardRadii;
    in vec2 v_scene;
    out vec4 color;
    float sheet(vec2 p) {
      vec2 size = vec2(u_tab.z - u_tab.x, u_tab.w - u_tab.y + 40.) * .5;
      float tab = roundedBox(p - u_tab.xy - size, size, vec4(u_radius, u_radius, 0., 0.));
      float page = u_tab.w - p.y;
      // Where they meet, the knife turned a corner.
      const float R = 11.;
      return max(R, min(tab, page)) - length(max(vec2(R - tab, R - page), 0.));
    }
    void main() {
      vec2 fall = away(v_scene, u_dark);
      float px = .5 / u_dpr;
      float d = sheet(v_scene);
      // The back of the folder shows above the edge, one sheet further down.
      float line = exp(-d * d * 1.8) * .14;
      float touching = softShadow(sheet(v_scene - fall * 1.2), 1.4) * .2;
      float near = softShadow(sheet(v_scene - fall * 1.8), 3.4) * .1;
      float around = softShadow(d, 3.) * .05;
      float shade = 1. - (1. - line) * (1. - touching) * (1. - near) * (1. - around) * .984;
      // By lamplight a thin line is lost, so the back lies in a deep pocket, as
      // dark as a slot, with the front sheet's own shade across it.
      float over = softShadow(sheet(v_scene - fall * 2.), 11.) * .5;
      float pocket = 1. - (1. - .36) * (1. - over) * (1. - min(shade * 1.8, .6));
      shade = mix(shade, pocket, u_dark);
      float inside = smoothstep(px, -px, d);
      float within = smoothstep(px, -px, roundedBox(v_scene - u_card.xy, u_card.zw, u_cardRadii) + 1.);
      vec4 paint = vec4(SHADE * mix(1., .1, u_dark), 1.) * shade * (1. - inside);
      // The cut side of the sheet, seen where it turns from the light.
      float wall = smoothstep(px, -px, sheet(v_scene - fall * .9));
      paint = lay(paint, u_paper * daylight(v_scene, u_dark) * mix(vec3(.87, .865, .86), vec3(.6), u_dark), wall * (1. - inside));
      vec2 e = vec2(.5, 0.);
      vec2 n = normalize(vec2(sheet(v_scene + e.xy) - sheet(v_scene - e.xy), sheet(v_scene + e.yx) - sheet(v_scene - e.yx)) + 1e-5);
      vec3 face = u_paper * daylight(v_scene, u_dark);
      face *= 1. + smoothstep(-1.4, 0., d) * dot(n, -fall) * mix(.03, .3, u_dark);
      // Only the rim is painted: past it this is the sheet already drawn.
      color = lay(paint, face, inside * smoothstep(-6., -1., d)) * within;
    }`);
    // A strip of deeper paper laid in the slot.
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
      vec4 paint = vec4(SHADE * mix(1., .1, u_dark), 1.) * shade;
      vec3 ink = mix(u_color.rgb, u_well, .24);
      vec2 n = roundedBoxNormal(v_local, u_half, u_radii);
      ink *= 1. - smoothstep(-2.5, 0., d) * dot(n, fall) * .07;
      paint = lay(paint, ink * daylight(v_scene, u_dark), smoothstep(px, -px, d));
      color = paint * u_opacity;
    }`);
    // A disc punched from the same sheet, riding a little above the slot.
    const knob = program(/* glsl */ `
    ${SHAPE_UNIFORMS}
    ${LIGHT}
    out vec4 color;
    float disc(vec2 shift) { return roundedBox(v_local - shift, u_half, u_radii); }
    void main() {
      vec2 fall = away(v_scene, u_dark);
      float px = .5 / u_dpr;
      float d = disc(vec2(0.));
      vec2 foot = vec2(0., .9);
      float high = 1. - .55 * u_press;
      float line = exp(-d * d * 1.6) * .12;
      float touching = softShadow(disc(foot + fall * .8), 1.4) * .24;
      float near = softShadow(disc(foot + fall * 1.5 * high), 2.8 * high) * .13;
      float shade = 1. - (1. - line) * (1. - touching) * (1. - near);
      shade = mix(shade, min(shade * 1.9, .8), u_dark);
      vec4 paint = vec4(SHADE * mix(1., .1, u_dark), 1.) * shade;
      vec3 board = u_color.rgb * daylight(v_scene, u_dark);
      // By lamplight a disc of the page's own paper would sink into its slot.
      board *= mix(1., 2.2, u_dark);
      paint = lay(paint, board * mix(vec3(.87, .865, .86), vec3(.62), u_dark), smoothstep(px, -px, disc(foot)));
      vec2 n = roundedBoxNormal(v_local, u_half, u_radii);
      vec3 face = board * (1. - .02 * u_press + smoothstep(-1.1, 0., d) * dot(n, -fall) * mix(.03, .12, u_dark));
      paint = lay(paint, face, smoothstep(px, -px, d));
      color = paint * u_opacity;
    }`);
    const stickers = createStickers(kit);
    /** What is left of a key's travel, read from the transform that moves it. */
    const heightOf = (shape) => {
        const full = HEIGHTS[shape.target] ?? 2;
        if (shape.isDisabled)
            return 0.2;
        if (full < 2)
            return full * (1 - 0.7 * shape.press);
        const { transform } = getComputedStyle(shape.el);
        return transform === 'none' ? full : full - new DOMMatrix(transform).m42;
    };
    const CUT = 'data-skeu-cut';
    const cut = new Set();
    /** Cuts the edge for every row of tabs that stands directly on `card`, or on the page. */
    const drawTabs = (frame, card) => {
        const root = (card?.el ?? frame.shapes[0]?.el)?.closest('[data-skeu-scene]');
        if (!root)
            return;
        const origin = root.getBoundingClientRect();
        for (const row of (card?.el ?? root).querySelectorAll('.astryx-tab-list:not([data-orientation="vertical"])')) {
            if (row.closest('dialog,[popover],[data-astryx-layer-root]'))
                continue;
            const under = row.closest('[data-skeu-lit="sheet"],[data-skeu-lit="well"],.astryx-card:not([data-variant="transparent"])');
            if (under !== (card?.el ?? null))
                continue;
            const tab = row.querySelector('.astryx-tab[data-selected]');
            if (!tab)
                continue;
            const [strip, open] = [row.getBoundingClientRect(), tab.getBoundingClientRect()];
            if (strip.width < 1 || open.width < 1)
                continue;
            const bottom = strip.bottom - origin.top;
            const [left, right] = [Math.max(open.left, strip.left) - origin.left, Math.min(open.right, strip.right) - origin.left];
            const top = open.top - origin.top;
            const [from, to, high] = card ? [card.x, card.x + card.width, card.y] : [0, frame.sceneWidth, 0];
            const middle = card ? [card.x + card.width / 2, card.y + card.height / 2, card.width / 2, card.height / 2] : [0, 0, 1e5, 1e5];
            const { view } = frame;
            if (bottom < view.y - 20 || high > view.y + view.height + 20)
                continue;
            tabs.set({
                u_view: [view.x, view.y, view.width, view.height],
                u_quad: [from, high, to - from, bottom - high + 8], u_center: [0, 0],
                u_tab: [left, top, right, bottom], u_radius: 12, u_dark: frame.isDark, u_dpr: frame.dpr,
                u_card: middle, u_cardRadii: card?.radii ?? [0, 0, 0, 0],
                u_paper: (card?.color ?? frame.ground).slice(0, 3),
            });
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            if (!cut.has(row)) {
                cut.add(row);
                row.setAttribute(CUT, '');
            }
        }
    };
    const draw = (frame) => {
        bindScreen();
        gl.disable(gl.BLEND);
        const accent = frame.token('--color-accent').slice(0, 3);
        const wellColor = frame.token('--skeu-well').slice(0, 3);
        for (const each of [ground, sheet, key, well, tabs, fill, knob])
            each.set({ u_sceneWidth: frame.sceneWidth });
        ground.set({ u_ground: frame.ground.slice(0, 3) });
        drawView(ground, frame);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        well.set({ u_accent: accent, u_ring: 0 });
        fill.set({ u_well: wellColor });
        drawTabs(frame, null);
        for (const shape of frame.shapes) {
            if (shape.kind === 'sheet') {
                const isColoured = shape.target === 'card' && (shape.el.dataset.variant ?? '') in BY_TINT;
                sheet.set({ u_veined: isColoured, u_seed: isColoured ? firstWords(shape.el) : 0 });
                // A chosen card goes one sheet down: the page closes over it as a tray.
                if (shape.on < 1)
                    drawShape(sheet, frame, { ...shape, opacity: shape.opacity * (1 - shape.on) }, 12);
                if (shape.on > 0) {
                    // A ticked box inside says so plainly. Without one, a thin edge has to.
                    well.set({ u_ring: shape.el.querySelector('[data-checked]') ? 0 : 1 });
                    drawShape(well, frame, { ...shape, on: 0, opacity: shape.opacity * shape.on }, 4);
                    well.set({ u_ring: 0 });
                }
                drawTabs(frame, shape);
            }
            else if (shape.kind === 'well')
                drawShape(well, frame, shape, 4);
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
                drawShape(key, frame, shape, 12);
            }
            else
                drawShape(knob, frame, shape, 12);
        }
        stickers.draw(frame);
        return false;
    };
    const dispose = () => {
        cut.forEach(row => row.removeAttribute(CUT));
        stickers.dispose();
    };
    return { draw, dispose };
};

import type {Frame, Kit, Shape} from 'astryx-skeuomorphic/scene';
import {LIGHT} from './light.js';

/**
 * The few real things kept on the page: a strip of washi tape, a pressed
 * leaf, a twine bow, a brass clip, a wax seal. Each is modelled as a height
 * and a colour, lit by the page's own light and baked once into a texture.
 */
type Kind = 'tape' | 'leaf' | 'bow' | 'clip' | 'seal';

interface Thing {
  /** Order in the shader. */
  index: number;
  /** The part that must stay clear of text, in CSS pixels. */
  width: number;
  height: number;
  /** Where its centre may go on a card, best first. */
  spots: (card: Shape) => [x: number, y: number][];
  /** Distance from its centre to the card's edge, if it lies across it. */
  edge?: number;
}

/** Room round a thing for its shadow. */
const MARGIN = 14;

const THINGS: Record<Kind, Thing> = {
  tape: {index: 0, width: 92, height: 27, edge: -1, spots: c => [[c.width - 86, 1], [c.width * 0.62, 1], [86, 1]]},
  leaf: {index: 1, width: 58, height: 84, spots: c => [[c.width - 44, c.height - 46], [c.width - 42, 20]]},
  bow: {index: 2, width: 78, height: 56, edge: -9, spots: c => [[c.width - 66, 9], [c.width / 2, 9]]},
  clip: {index: 3, width: 16, height: 48, edge: -13, spots: c => [[c.width - 40, 13], [c.width * 0.7, 13]]},
  seal: {index: 4, width: 44, height: 44, spots: c => [[c.width - 40, c.height - 34], [c.width - 40, 34]]},
};

export const BY_TINT: Record<string, Kind> = {
  yellow: 'leaf', orange: 'leaf', green: 'leaf',
  pink: 'bow', red: 'bow',
  purple: 'seal',
  blue: 'clip', cyan: 'clip', teal: 'clip', gray: 'clip',
};

// ---- What they are made of ---------------------------------------------------

const MODEL = /* glsl */ `
uniform float u_dark;
uniform int u_kind;
uniform float u_edge; // the card's own edge, down from the thing's centre
in vec2 v_scene;

mat2 turn(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
float fbm(vec2 p) {
  return valueNoise(p) * .5 + valueNoise(p * 2.03 + 7.) * .3 + valueNoise(p * 4.1 + 3.) * .2;
}
/** Distance to a line, and how far along it. */
vec2 toLine(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float t = clamp(dot(p - a, ab) / dot(ab, ab), 0., 1.);
  return vec2(length(p - a - ab * t), t);
}

struct Bit { vec3 color; float cover; float height; float gloss; };

Bit tape(vec2 p) {
  // Thin rice paper: it sinks over the card's edge and lets it show.
  float over = 1.1 * smoothstep(-1.2, 1.2, p.y - u_edge);
  vec2 q = turn(-.055) * p;
  float tear = (fbm(vec2(q.y * .55, sign(q.x) * 9.)) - .5) * 4.5 + (valueNoise(vec2(q.y * 2.6, q.x > 0. ? 2. : 8.)) - .5) * 1.3;
  float end = 44. + tear - abs(q.x);
  float side = 10. - abs(q.y);
  float cover = smoothstep(-.15, .15, min(end, side));
  float mull = fbm(q * vec2(.16, .5) + 4.);
  float crease = (fbm(vec2(q.x * .13 + q.y * .05, q.y * .02)) - .5) * .9;
  vec3 c = mix(vec3(.94, .885, .715), vec3(.96, .915, .775), mull);
  // Its torn ends are thinner and paler.
  float thin = smoothstep(2.6, 0., end);
  c = mix(c, vec3(.985, .955, .87), thin * .7);
  return Bit(c, cover * mix(.86, .5, thin) * mix(.96, 1., mull), .5 + over + crease, .0);
}

Bit leaf(vec2 p) {
  vec2 q = turn(-.5) * p;
  q.x -= .0045 * (q.y + 6.) * (q.y + 6.) - 1.2; // a slight bend in the midrib
  float t = (34. - q.y) / 70.; // 0 at the foot, 1 at the tip
  float x = abs(q.x);
  bool isLeft = q.x < 0.;
  // Veins leave the midrib at a slant and end in the lobes, so both follow s.
  float s = t - x * .0125 + (isLeft ? .022 : 0.);
  float at = s * 4.7 + .35;
  float lobe = smoothstep(0., 1., abs(sin(3.14159 * at)));
  // Narrow at the foot, widest past the middle, blunt at the tip.
  float body = pow(clamp(t, 0., 1.), .75) * sqrt(max(1. - pow(clamp(t, 0., 1.), 5.), 0.)) * 1.12;
  float deep = .5 * smoothstep(1.02, .72, t);
  float w = 20. * body * (1. - deep * (1. - lobe)) + (fbm(q * .28 + 2.) - .5) * 2.4 * body;
  float d = (x - w) * .7;
  float cover = smoothstep(.35, -.35, d) * step(0., t) * step(t, 1.);

  float rib = exp(-x * x / mix(1.5, .3, clamp(t, 0., 1.)));
  float v = abs(fract(at) - .5) / 4.7 * 70. * .75;
  float veins = exp(-v * v / .28) * smoothstep(w, w * .35, x);
  float net = fbm(q * 1.5);
  float mottle = fbm(q * .11 + 11.);
  vec3 c = mix(vec3(.565, .45, .315), vec3(.67, .545, .375), mottle);
  c = mix(c, vec3(.52, .505, .37), smoothstep(.5, .8, fbm(q * .07 + 3.)) * .55);
  c = mix(c, vec3(.45, .33, .22), smoothstep(-3.2, .2, d) * .45);
  c *= .92 + .14 * net;
  c = mix(c, vec3(.76, .65, .47), clamp(rib * .7 + veins * .3, 0., 1.));
  // Pressed flat, but the lobes still curl a little off the page.
  float h = .6 + 1.5 * smoothstep(6., 22., x) + (mottle - .5) * 1.6 + rib * .5 + veins * .22 + net * .14;

  vec2 stem = toLine(q, vec2(0., 30.), vec2(-2.2, 42.));
  float stalk = smoothstep(1.05, .6, stem.x);
  if (stalk > cover) return Bit(vec3(.55, .41, .24), stalk, 1.2 + sqrt(max(1. - stem.x * stem.x, 0.)), .05);
  return Bit(c, cover, h, .04);
}

vec2 bezier(vec2 a, vec2 b, vec2 c, vec2 d, float t) {
  float u = 1. - t;
  return u * u * u * a + 3. * u * u * t * b + 3. * u * t * t * c + t * t * t * d;
}
/** Two plies of jute, twisted. Lies over whatever is already there. */
void twine(inout Bit bit, vec2 p, vec2 a, vec2 b, vec2 c, vec2 d, float from, float to) {
  const int STEPS = 26;
  float best = 1e3, along = 0., side = 0., lift = 0., run = 0.;
  vec2 last = a;
  for (int i = 1; i <= STEPS; i++) {
    float t = float(i) / float(STEPS);
    vec2 next = bezier(a, b, c, d, t);
    vec2 hit = toLine(p, last, next);
    float step_ = length(next - last);
    if (hit.x < best) {
      best = hit.x;
      along = run + hit.y * step_;
      vec2 dir = (next - last) / max(step_, 1e-3);
      side = dot(p - last, vec2(-dir.y, dir.x));
      lift = mix(from, to, t - (1. - hit.y) / float(STEPS));
    }
    run += step_;
    last = next;
  }
  float R = 1.55;
  float ply = sin(along * 1.75 + side * 1.5);
  float r = R + .18 * ply + (hash(floor(p * 5.)) - .5) * .34;
  float cover = smoothstep(.22, -.22, best - r);
  float round_ = sqrt(max(1. - best * best / (R * R * 1.15), 0.));
  float h = lift + round_ * 1.7 + ply * .32 * round_;
  if (cover < .02 || h < bit.height && bit.cover > .5) return;
  vec3 col = mix(vec3(.58, .45, .30), vec3(.79, .67, .49), .5 + .5 * ply);
  col *= .84 + .3 * hash(floor(vec2(along * 3., side * 4.)));
  bit = Bit(col, max(cover, bit.cover), h, 0.);
}
Bit bow(vec2 p) {
  Bit bit = Bit(vec3(0.), 0., 0., 0.);
  twine(bit, p, vec2(0, 0), vec2(-5, 8), vec2(-19, 15), vec2(-25, 24), 1., .2);
  twine(bit, p, vec2(0, 0), vec2(4, 9), vec2(12, 14), vec2(20, 26), 1., .2);
  twine(bit, p, vec2(0, 0), vec2(-14, -20), vec2(-37, -13), vec2(-31, -2), 1.8, 2.4);
  twine(bit, p, vec2(-31, -2), vec2(-27, 7), vec2(-11, 3), vec2(0, 0), 2.4, 3.);
  twine(bit, p, vec2(0, 0), vec2(13, -22), vec2(36, -17), vec2(32, -4), 1.8, 2.4);
  twine(bit, p, vec2(32, -4), vec2(28, 6), vec2(12, 4), vec2(0, 0), 2.4, 3.);
  twine(bit, p, vec2(-2.6, 2.4), vec2(-3.6, -2.4), vec2(2.4, -4.), vec2(3., 2.), 3.6, 4.6);
  twine(bit, p, vec2(-2.4, -1.4), vec2(-1., 3.4), vec2(3., 3.), vec2(2.6, -1.6), 4.2, 5.);
  return bit;
}

void wire(inout Bit bit, float d, float lift) {
  float R = 1.05;
  float cover = smoothstep(.2, -.2, d - R);
  float h = lift + sqrt(max(R * R - d * d, 0.)) * 1.3;
  if (cover < .02 || h < bit.height && bit.cover > .5) return;
  bit = Bit(vec3(.76, .60, .33), max(cover, bit.cover), h, 1.);
}
float arc(vec2 p, float r, float up) { return p.y * up > 0. ? abs(length(p) - r) : 1e3; }
Bit clip(vec2 p) {
  vec2 q = turn(.07) * p;
  Bit bit = Bit(vec3(0.), 0., 0., 0.);
  // The inner loop goes behind the card, so only its top shows, past the edge.
  if (p.y < u_edge + .4) {
    wire(bit, arc(q - vec2(-1., -11.5), 3.6, -1.), 0.);
    wire(bit, min(toLine(q, vec2(-4.6, -11.5), vec2(-4.6, 0.)).x, toLine(q, vec2(2.6, -11.5), vec2(2.6, 0.)).x), 0.);
  }
  wire(bit, arc(q - vec2(0., -15.), 5.6, -1.), 1.);
  wire(bit, min(toLine(q, vec2(-5.6, -15.), vec2(-5.6, 9.)).x, toLine(q, vec2(5.6, -15.), vec2(5.6, 15.)).x), 1.);
  wire(bit, arc(q - vec2(0., 15.), 5.6, 1.), 1.);
  wire(bit, toLine(q, vec2(-5.6, 15.), vec2(-5.6, 8.)).x, 1.);
  return bit;
}

Bit seal(vec2 p) {
  float a = atan(p.y, p.x);
  float r = length(p);
  // It ran out unevenly under the stamp.
  float R = 18.4 + 1.5 * sin(a * 2. + .7) + .9 * sin(a * 3. + 2.) + .55 * sin(a * 7.);
  float d = r - R;
  float cover = smoothstep(.3, -.3, d);
  float bulge = sqrt(max(1. - pow(clamp((r - (R + 12.8) * .5) / ((R - 12.8) * .5), -1., 1.), 2.), 0.));
  float h = r > 12.8 ? 2. + 2.3 * bulge : 2.;
  h += .5 * smoothstep(13.2, 12., r) * smoothstep(10.8, 11.6, r);
  // A sprig, raised by the stamp.
  float sprig = smoothstep(1., .3, toLine(p, vec2(0., 8.), vec2(0., -8.)).x);
  for (int i = 0; i < 3; i++) {
    vec2 at = vec2(abs(p.x), p.y - 4.4 + float(i) * 4.4);
    vec2 l = turn(.75) * (at - vec2(2.7, -1.8));
    sprig = max(sprig, smoothstep(1.15, .6, length(l * vec2(.36, .82))));
  }
  h += .95 * sprig * step(r, 11.);
  h += (fbm(p * .5) - .5) * .3;
  vec3 c = mix(vec3(.50, .235, .205), vec3(.57, .29, .25), bulge * .6 + sprig * .4);
  return Bit(c, cover, h, .55);
}

Bit model(vec2 p) {
  if (u_kind == 0) return tape(p);
  if (u_kind == 1) return leaf(p);
  if (u_kind == 2) return bow(p);
  if (u_kind == 3) return clip(p);
  return seal(p);
}
`;

/** A steady number from a card's own heading, to vary cards without chance. */
export const firstWords = (el: HTMLElement) =>
  [...(el.querySelector('h1,h2,h3,h4,h5,h6')?.textContent ?? '')]
    .reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 1009, 0);

export function createStickers({gl, program, target, bindScreen}: Kit) {
  // Pass one: colour and height, averaged over 9 points a pixel.
  const shapePass = program(/* glsl */ `
    ${MODEL}
    uniform float u_scale;
    layout(location = 0) out vec4 o_color;
    layout(location = 1) out vec4 o_form;
    void main() {
      vec4 sum = vec4(0.);
      vec2 form = vec2(0.);
      for (int i = 0; i < 9; i++) {
        vec2 jitter = (vec2(i % 3, i / 3) - 1.) / 3. / u_scale;
        Bit bit = model(v_scene + jitter);
        sum += vec4(bit.color, 1.) * bit.cover;
        form += vec2(bit.height, bit.gloss) * bit.cover;
      }
      o_color = sum / 9.;
      o_form = vec4(form / 9. / 6., 0., 1.);
    }`);

  // Pass two: light it, and find what it hides from the light.
  const lightPass = program(/* glsl */ `
    ${LIGHT}
    uniform sampler2D u_paint, u_form;
    uniform vec2 u_size;
    uniform float u_dark, u_scale;
    in vec2 v_scene;
    out vec4 color;
    vec2 uv(vec2 p) { return vec2(.5) + vec2(p.x, -p.y) / u_size; }
    float tall(vec2 p) { return texture(u_form, uv(p)).x * 6.; }
    void main() {
      vec4 paint = texture(u_paint, uv(v_scene));
      vec4 form = texture(u_form, uv(v_scene));
      float gloss = form.y * 6. / max(paint.a, .02);
      vec2 fall = vec2(.42, .9);

      float e = .7 / min(u_scale, 1.6);
      vec2 slope = vec2(tall(v_scene + vec2(e, 0.)) - tall(v_scene - vec2(e, 0.)),
                        tall(v_scene + vec2(0., e)) - tall(v_scene - vec2(0., e))) / (2. * e);
      vec3 n = normalize(vec3(-slope * .75, 1.));
      vec3 toLight = normalize(vec3(-fall * .95, 1.15));
      vec3 flat_ = paint.rgb / max(paint.a, .02);
      vec3 base = toLinear(clamp(flat_, 0., 1.));
      // Broad window light, some of it from the whole room.
      float sun = max(dot(n, toLight), 0.) / toLight.z;
      vec3 lit = base * mix(sun, 1., .38);
      vec3 halfway = normalize(toLight + vec3(0., 0., 1.));
      float shine = pow(max(dot(n, halfway), 0.), 38.) * .32 + pow(max(dot(n, halfway), 0.), 7.) * .05;
      if (gloss > .8) {
        // Metal has no colour of its own light; it shows the room.
        float up = dot(n.xy, -normalize(fall));
        vec3 room = mix(vec3(.10, .055, .02), vec3(.78, .55, .26), smoothstep(-.75, .35, up));
        room = mix(room, vec3(1., .93, .76), smoothstep(.42, .62, up) * smoothstep(.95, .75, up));
        lit = mix(room, base, .25);
      } else lit += vec3(1., .96, .9) * shine * gloss;
      vec3 seen = toSrgb(lit) * paint.a;

      // Shadow: how much of the thing lies toward the light, near and far.
      float near = 0., far = 0.;
      for (int i = 0; i < 20; i++) {
        float a = float(i) * 2.39996;
        float r = sqrt((float(i) + .5) / 20.);
        vec2 q = vec2(cos(a), sin(a)) * r;
        vec4 one = texture(u_form, uv(v_scene - fall * 1.1 + q * 1.5));
        near += smoothstep(0., .1, one.x) * texture(u_paint, uv(v_scene - fall * 1.1 + q * 1.5)).a;
        vec2 there = v_scene - fall * 3.2 + q * 5.;
        far += clamp(tall(there) / 2.6, 0., 1.3);
      }
      float shade = 1. - (1. - near / 20. * .27) * (1. - far / 20. * .14);
      shade = mix(shade, min(shade * 1.8, .8), u_dark);
      color = vec4(seen, paint.a) + vec4(SHADE * mix(1., .1, u_dark), 1.) * shade * (1. - paint.a);
    }`);

  // Out on the page: pixel for pixel, in whatever light falls there.
  const place = program(/* glsl */ `
    ${LIGHT}
    uniform sampler2D u_baked;
    uniform vec2 u_size;
    uniform float u_dark, u_opacity;
    in vec2 v_scene;
    in vec2 v_local;
    out vec4 color;
    void main() {
      vec4 c = texture(u_baked, vec2(.5) + vec2(v_local.x, -v_local.y) / u_size);
      vec3 lit = daylight(v_scene, u_dark);
      color = vec4(c.rgb * mix(lit, lit * vec3(.86, .82, .75), u_dark), c.a) * u_opacity;
    }`);

  const textures = new Set<WebGLTexture>();
  const baked = new Map<string, ReturnType<typeof target>>();
  const bake = (kind: Kind, scale: number, isDark: boolean) => {
    const name = `${kind} ${scale} ${isDark}`;
    let done = baked.get(name);
    if (done) return done;
    const thing = THINGS[kind];
    const size = [thing.width + 2 * MARGIN, thing.height + 2 * MARGIN];
    const quad = [-size[0] / 2, -size[1] / 2, ...size];
    const common = {u_view: quad, u_quad: quad, u_center: [0, 0], u_size: size, u_dark: isDark, u_scale: scale, u_kind: thing.index, u_edge: thing.edge ?? 999};
    const form = target(2);
    form.resize(size[0] * scale, size[1] * scale);
    form.bind();
    gl.disable(gl.BLEND);
    shapePass.set(common);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    done = target();
    done.resize(size[0] * scale, size[1] * scale);
    done.bind();
    lightPass.set(common);
    lightPass.texture('u_paint', form.textures[0], 0);
    lightPass.texture('u_form', form.textures[1], 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    form.textures.forEach(texture => gl.deleteTexture(texture));
    done.textures.forEach(texture => textures.add(texture));
    baked.set(name, done);
    bindScreen();
    gl.enable(gl.BLEND);
    return done;
  };

  // ---- Which cards, and where -------------------------------------------------

  /** Decided when a card is first seen, then kept for as long as it lives. */
  const chosen = new WeakMap<HTMLElement, Kind | null>();
  const placed = new WeakMap<HTMLElement, {key: string; at: [number, number] | null}>();

  const choose = (cards: Shape[]) => {
    let [tinted, plain] = [0, 0];
    for (const {el, target: part} of cards) {
      const tint = el.dataset.variant ?? '';
      const kind = BY_TINT[tint];
      // Two tinted cards in three carry something; one plain card in five.
      const isPicked = part === 'card' && !el.matches('.astryx-selectable-card,.astryx-clickable-card') &&
        (kind ? tinted++ % 3 !== 1 : plain++ % 5 === 0);
      if (!chosen.has(el)) chosen.set(el, !isPicked ? null : kind ?? (firstWords(el) % 3 !== 0 ? 'clip' : 'tape'));
    }
  };

  /** Everything a thing must not touch: words, pictures and controls. */
  const busy = (root: Element) => {
    const origin = root.getBoundingClientRect();
    const boxes: DOMRect[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (walker.nextNode()) {
      if (!walker.currentNode.textContent?.trim() || walker.currentNode.parentElement?.closest('style,dialog,[popover]')) continue;
      range.selectNodeContents(walker.currentNode);
      boxes.push(...range.getClientRects());
    }
    for (const el of root.querySelectorAll('button,input,textarea,select,a,svg,img,[role]:not([role="group"],[role="radiogroup"],[role="main"],[role="list"])')) {
      if (!el.closest('dialog,[popover]')) boxes.push(el.getBoundingClientRect());
    }
    return boxes.filter(b => b.width > 1 && b.height > 1)
      .map(b => ({left: b.left - origin.left, top: b.top - origin.top, right: b.right - origin.left, bottom: b.bottom - origin.top}));
  };

  const draw = (frame: Frame) => {
    const cards = frame.shapes.filter(shape => shape.kind === 'sheet');
    choose(cards);
    let boxes: ReturnType<typeof busy> | null = null;
    const scale = Math.max(1, Math.round(frame.dpr * 4) / 4);
    for (const card of cards) {
      const kind = chosen.get(card.el);
      if (!kind) continue;
      const thing = THINGS[kind];
      const key = [card.x, card.y, card.width, card.height].map(Math.round).join() + frame.shapes.length + document.fonts.status + card.el.textContent;
      let spot = placed.get(card.el);
      if (spot?.key !== key) {
        const root = card.el.closest('[data-_skeu-scene]');
        boxes ??= root ? busy(root) : [];
        const clear = 5;
        const at = thing.spots(card).find(([x, y]) => {
          const [left, top] = [card.x + x - thing.width / 2 - clear, card.y + y - thing.height / 2 - clear];
          const [right, bottom] = [left + thing.width + 2 * clear, top + thing.height + 2 * clear];
          return left >= card.x && right <= frame.sceneWidth && top >= 0 &&
            !boxes!.some(b => b.left < right && b.right > left && b.top < bottom && b.bottom > top);
        });
        spot = {key, at: at ?? null};
        placed.set(card.el, spot);
      }
      if (!spot.at) continue;
      const size = [thing.width + 2 * MARGIN, thing.height + 2 * MARGIN];
      // On whole device pixels, so the baked picture stays sharp.
      const snap = (value: number) => Math.round(value * frame.dpr) / frame.dpr;
      const [x, y] = [snap(card.x + spot.at[0] - size[0] / 2), snap(card.y + spot.at[1] - size[1] / 2)];
      const {view} = frame;
      if (y > view.y + view.height || y + size[1] < view.y) continue;
      const picture = bake(kind, scale, frame.isDark);
      place.set({
        u_view: [view.x, view.y, view.width, view.height],
        u_quad: [x, y, ...size], u_center: [x + size[0] / 2, y + size[1] / 2], u_size: size,
        u_dark: frame.isDark, u_opacity: card.opacity, u_sceneWidth: frame.sceneWidth,
      });
      place.texture('u_baked', picture.textures[0], 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  };

  const dispose = () => textures.forEach(texture => gl.deleteTexture(texture));
  return {draw, dispose};
}

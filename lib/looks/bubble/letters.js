import { SHAPE_UNIFORMS } from 'astryx-skeuomorphic/scene';
const BENT = 'data-skeu-bent';
/** Hides only the ink: the words are still there to press, find and read out. */
export const LETTERS_CSS = `[data-skeu-lit][${BENT}]:is(.astryx-button, .astryx-toggle-button), [data-skeu-lit][${BENT}] .astryx-segmented-control-item { -webkit-text-fill-color: transparent !important; }`;
/** Words as they lie in the groove, with no bubble over them. */
const PLAIN = /* glsl */ `
${SHAPE_UNIFORMS}
uniform sampler2D u_words;
out vec4 color;
void main() { color = textureLod(u_words, v_local / (2. * u_half) + .5, 0.) * u_opacity; }`;
/** What a bubble needs to bend the words under it. */
export const LETTERS = /* glsl */ `
uniform sampler2D u_words; // the words of the groove it slides in
uniform vec4 u_wordsBox;   // where that groove is: x, y, width, height
uniform float u_lift;      // 0 at rest, 1 on the move
vec4 word(vec2 scene) { return textureLod(u_words, (scene - u_wordsBox.xy) / u_wordsBox.zw, 0.); }
/**
 * Lays the words on c, larger in the middle, and drawn out round its ends. Along
 * its length it curves too, but there they only swell: folded, they are a mess.
 */
vec3 letters(vec3 c, vec2 dir, float s, float size) {
  vec2 from = v_scene - v_local * vec2(.05, .14) * u_lift;
  float bend = pow(smoothstep(.12, 1., s), 2.) * size * 1.15 * u_lift * dir.x * dir.x;
  // Blue bends more than red.
  vec4 r = word(from - dir * bend * .94), g = word(from - dir * bend), b = word(from - dir * bend * 1.06);
  // Side on, the skin is a mirror and hides them.
  float seen = 1. - .85 * u_lift * smoothstep(.72, .98, s) * dir.x * dir.x;
  return c * (1. - vec3(r.a, g.a, b.a) * seen) + vec3(r.r, g.g, b.b) * seen;
}
uniform vec4 u_poke;  // where a finger came down, how far in it is, how strong the ripple from it
uniform float u_ring; // how far round that ripple has got
/** Lays a button's words on c. A finger dents the skin over them, and letting go sends a ripple across. */
vec3 poked(vec3 c) {
  vec2 off = v_local - u_poke.xy;
  float far = length(off) + .001;
  float dent = u_poke.z * exp(-far * far / (u_half.y * u_half.y * 2.4));
  float ripple = u_poke.w * sin(far * .19 - u_ring) * exp(-far / 120.) * smoothstep(0., 9., far);
  vec2 bend = off * dent * .24 + off / far * ripple * 2.8;
  // Loading, the whole skin rolls slowly.
  float turn = u_busy.y * 12.566;
  bend += u_busy.x * vec2(sin(v_local.y * .22 + v_local.x * .05 - turn), .8 * cos(v_local.x * .1 - turn));
  vec4 r = word(v_scene - bend * .62), g = word(v_scene - bend), b = word(v_scene - bend * 1.38);
  return c * (1. - vec3(r.a, g.a, b.a)) + vec3(r.r, g.g, b.b);
}
`;
/**
 * Text is above the canvas, where no shader can reach it. So while a selection
 * slides, the words it passes are painted here instead, for it to bend.
 */
export function createLetters({ gl, program, drawShape }) {
    const plain = program(PLAIN);
    const context = document.createElement('canvas').getContext('2d');
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
        gl.texParameteri(gl.TEXTURE_2D, name, gl.LINEAR);
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
        gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const range = document.createRange();
    let bent = new Set();
    /** Where each button was last touched, from its middle. By keyboard, that is its middle. */
    const pokes = new WeakMap();
    const upload = () => {
        gl.activeTexture(gl.TEXTURE5);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, context.canvas);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    };
    /** The one run of words that shows in a button. An icon beside it stays as it is. */
    const wordsOf = (button) => {
        const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
        const seen = [];
        while (walker.nextNode()) {
            const text = walker.currentNode;
            const el = text.parentElement;
            if (!text.nodeValue.trim() || el.offsetWidth < 2 || getComputedStyle(el).visibility === 'hidden')
                continue;
            seen.push({ text, el });
        }
        // One line only: a wrapped label is more than a canvas can set in one go.
        if (seen.length !== 1 || seen[0].el.scrollWidth > seen[0].el.clientWidth + 1)
            return null;
        range.selectNodeContents(seen[0].text);
        return range.getClientRects().length === 1 ? seen[0] : null;
    };
    /** Paints every label of a control. False if one has more than plain words. */
    const paint = (control, dpr) => {
        const box = control.getBoundingClientRect();
        const items = [...control.querySelectorAll('.astryx-segmented-control-item')];
        const labels = (items.length ? items : [control]).map(item => {
            if (item === control)
                return wordsOf(control);
            const walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
            const text = walker.nextNode();
            const el = text?.parentElement;
            return text && el && !walker.nextNode() && !item.querySelector('svg,img') && el.scrollWidth <= el.clientWidth + 1 ? { text, el } : null;
        });
        if (!labels.length || labels.includes(null))
            return false;
        const { canvas } = context;
        // Setting the size also wipes it.
        canvas.width = Math.max(1, Math.round(box.width * dpr));
        canvas.height = Math.max(1, Math.round(box.height * dpr));
        context.scale(canvas.width / box.width, canvas.height / box.height);
        context.textBaseline = 'alphabetic';
        for (const { text, el } of labels) {
            const style = getComputedStyle(el);
            context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
            if ('letterSpacing' in context)
                context.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
            context.direction = style.direction;
            context.textAlign = 'left';
            context.fillStyle = style.color;
            range.selectNodeContents(text);
            const at = range.getBoundingClientRect();
            const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = context.measureText(text.nodeValue);
            // A button in mid-bounce is stretched, and its words with it.
            const [across, along] = [box.width / (control.offsetWidth || box.width), box.height / (control.offsetHeight || box.height)];
            context.save();
            context.translate(at.left - box.left, at.top - box.top);
            context.scale(across, along);
            context.fillText(text.nodeValue, 0, (at.height / along - up - down) / 2 + up);
            context.restore();
        }
        return true;
    };
    return {
        texture,
        /** Call after what is behind the words is drawn, and before their bubble. */
        draw(frame, shape) {
            const groove = shape.target === 'segmented-control-item' ? shape.parent : null;
            if (!groove || groove.el.style.getPropertyValue('--_segmented-lens-visibility') !== 'visible')
                return null;
            const off = Math.abs(shape.x - groove.x - (shape.el.getBoundingClientRect().left - groove.el.getBoundingClientRect().left));
            if (!paint(groove.el, frame.dpr))
                return null;
            upload();
            plain.texture('u_words', texture, 5);
            drawShape(plain, frame, groove, 0);
            const t = Math.min(1, off / 24);
            return { groove, lift: t * t * (3 - 2 * t) };
        },
        /** The same for a button, whose bubble covers all its words. Null while nothing bends them. */
        press(frame, shape, since) {
            if ((shape.target !== 'button' && shape.target !== 'toggle-button') || shape.isDisabled || frame.reducesMotion)
                return null;
            const ripple = since < 1.3 ? Math.exp(-since * 2.6) * Math.min(1, (1.3 - since) * 4) : 0;
            const dent = shape.el.matches(':active') || shape.press < 0.99 ? shape.press : 0;
            if (ripple < 0.01 && dent < 0.01 && shape.busy < 0.01)
                return null;
            const tap = [...frame.taps].reverse().find(({ x, y }) => x > shape.x && x < shape.x + shape.width && y > shape.y && y < shape.y + shape.height);
            if (tap)
                pokes.set(shape.el, [tap.x - shape.x - shape.width / 2, tap.y - shape.y - shape.height / 2]);
            if (!paint(shape.el, frame.dpr))
                return null;
            upload();
            const [x, y] = pokes.get(shape.el) ?? [0, 0];
            return { groove: shape, lift: 0, poke: { x, y, dent, ripple, ring: since * 15 } };
        },
        /** Hands every other control its own words back. */
        show(moving) {
            for (const el of bent)
                if (!moving.has(el))
                    el.removeAttribute(BENT);
            for (const el of moving)
                if (!bent.has(el))
                    el.setAttribute(BENT, '');
            bent = moving;
        },
        dispose: () => bent.forEach(el => el.removeAttribute(BENT)),
    };
}

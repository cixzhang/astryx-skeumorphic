import { SHAPE_UNIFORMS } from 'astryx-skeuomorphic/scene';
const BENT = 'data-_skeu-bent';
/** Hides only the ink: the words are still there to press, find and read out. */
export const LETTERS_CSS = `[data-_skeu-lit][${BENT}], [data-_skeu-lit][${BENT}] * { -webkit-text-fill-color: transparent !important; }`;
/** Words as they lie in the groove, with no bubble over them. */
const PLAIN = /* glsl */ `
${SHAPE_UNIFORMS}
uniform sampler2D u_words;
out vec4 color;
void main() { color = textureLod(u_words, v_local / (2. * u_half) + .5, 0.) * u_opacity; }`;
/** What a bubble needs to bend the words under it. */
export const LETTERS = /* glsl */ `
uniform sampler2D u_words; // the words it holds, or those of the groove it slides in
uniform vec4 u_wordsBox;   // where those are: x, y, width, height
uniform float u_lift;      // 0 at rest, 1 on the move
uniform vec4 u_poke;       // where a finger came down, how far in it is, how strong the ripple from it
uniform float u_ring;      // how far round that ripple has got
vec4 word(vec2 scene) { return textureLod(u_words, (scene - u_wordsBox.xy) / u_wordsBox.zw, 0.); }
/**
 * Lays the words on c. Every bubble bends them by the same skin: on the move it
 * draws them out round its ends, a finger dents it, and letting go sends a ripple
 * across.
 */
vec3 letters(vec3 c, vec2 dir, float s, float size) {
  // On the move they are larger in the middle. Along its length the skin curves
  // too, but there they only swell: folded, they are a mess.
  vec2 from = v_scene - v_local * vec2(.05, .14) * u_lift;
  vec2 round = dir * pow(smoothstep(.12, 1., s), 2.) * size * 1.15 * u_lift * dir.x * dir.x;
  vec2 off = v_local - u_poke.xy;
  float far = length(off) + .001;
  float dent = u_poke.z * exp(-far * far / (size * size * 2.4));
  float ripple = u_poke.w * sin(far * .19 - u_ring) * exp(-far / 120.) * smoothstep(0., 9., far);
  vec2 bend = off * dent * .24 + off / far * ripple * 2.8;
  // Loading, the whole skin rolls slowly.
  float turn = u_busy.y * 12.566;
  bend += u_busy.x * vec2(sin(v_local.y * .22 + v_local.x * .05 - turn), .8 * cos(v_local.x * .1 - turn));
  // Blue bends more than red.
  vec4 r = word(from - round * .94 - bend * .62), g = word(from - round - bend), b = word(from - round * 1.06 - bend * 1.38);
  // Side on, the skin is a mirror and hides them.
  float seen = 1. - .85 * u_lift * smoothstep(.72, .98, s) * dir.x * dir.x;
  return c * (1. - vec3(r.a, g.a, b.a) * seen) + vec3(r.r, g.g, b.b) * seen;
}
`;
/**
 * Text is above the canvas, where no shader can reach it. So while a bubble
 * moves, its words are painted here instead, for it to bend.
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
    /** Where each bubble was last touched, from its middle. By keyboard, that is its middle. */
    const pokes = new WeakMap();
    const upload = () => {
        gl.activeTexture(gl.TEXTURE5);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, context.canvas);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    };
    /** Where each run of words breaks into lines. Looked for again only when its text or its room changes. */
    const broken = new WeakMap();
    const linesOf = (node, width) => {
        const text = node.nodeValue;
        const known = broken.get(node);
        if (known?.text === text && known.width === width)
            return known.lines;
        range.selectNodeContents(node);
        const lines = [];
        if (range.getClientRects().length < 2)
            lines.push([0, text.length]);
        else {
            let start = 0, middle = NaN;
            for (let i = 0; i < text.length; i++) {
                range.setStart(node, i);
                range.setEnd(node, i + 1);
                const { top, height, width: across } = range.getBoundingClientRect();
                if (!across)
                    continue;
                const at = top + height / 2;
                if (Math.abs(at - middle) > height / 2) {
                    if (i > start)
                        lines.push([start, i]);
                    start = i;
                }
                middle = at;
            }
            lines.push([start, text.length]);
        }
        broken.set(node, { text, width, lines });
        return lines;
    };
    /** Every line of words that shows in a part. Icons stay as they are. Null if a word is cut short, which a canvas cannot copy. */
    const wordsOf = (part) => {
        const walker = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
        const seen = [];
        while (walker.nextNode()) {
            const node = walker.currentNode;
            const el = node.parentElement;
            if (!node.nodeValue.trim() || el.offsetWidth < 2 || getComputedStyle(el).visibility === 'hidden')
                continue;
            if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth)
                return null;
            for (const [from, to] of linesOf(node, el.offsetWidth))
                seen.push({ node, el, from, to });
        }
        return seen.length ? seen : null;
    };
    /** Paints every word of a part. False if there are none, or not all can be. */
    const paint = (control, dpr) => {
        const box = control.getBoundingClientRect();
        if (Math.max(box.width, box.height) * dpr > 4096)
            return false;
        const words = wordsOf(control);
        if (!words)
            return false;
        const { canvas } = context;
        // Setting the size also wipes it.
        canvas.width = Math.max(1, Math.round(box.width * dpr));
        canvas.height = Math.max(1, Math.round(box.height * dpr));
        context.scale(canvas.width / box.width, canvas.height / box.height);
        context.textBaseline = 'alphabetic';
        for (const { node, el, from, to } of words) {
            const style = getComputedStyle(el);
            context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
            if ('letterSpacing' in context)
                context.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
            context.direction = style.direction;
            context.textAlign = 'left';
            context.fillStyle = style.color;
            range.setStart(node, from);
            range.setEnd(node, to);
            const at = range.getBoundingClientRect();
            const line = node.nodeValue.slice(from, to).trim();
            const text = style.textTransform === 'uppercase' ? line.toUpperCase() : line;
            const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = context.measureText(text);
            // A bubble in mid-bounce is stretched, and its words with it.
            const [across, along] = [box.width / (control.offsetWidth || box.width), box.height / (control.offsetHeight || box.height)];
            context.save();
            context.translate(at.left - box.left, at.top - box.top);
            context.scale(across, along);
            context.fillText(text, 0, (at.height / along - up - down) / 2 + up);
            context.restore();
        }
        return true;
    };
    return {
        texture,
        /**
         * The words a bubble bends now, or null while it is at rest. Call after what is
         * behind it is drawn, and before the bubble. `since` is seconds since it was
         * last touched.
         */
        bend(frame, shape, since) {
            // A selection slides over words that lie in its groove. Any other bubble holds its own.
            const slides = shape.target === 'segmented-control-item' && shape.parent;
            const groove = slides || shape;
            if (shape.isDisabled || shape.kind !== 'key')
                return null;
            const isSliding = !!slides && slides.el.style.getPropertyValue('--_segmented-lens-visibility') === 'visible';
            let lift = 0;
            if (slides && isSliding) {
                const off = Math.abs(shape.x - slides.x - (shape.el.getBoundingClientRect().left - slides.el.getBoundingClientRect().left));
                const t = Math.min(1, off / 24);
                lift = t * t * (3 - 2 * t);
            }
            const isStill = frame.reducesMotion;
            const ripple = since < 1.3 && !isStill ? Math.exp(-since * 2.6) * Math.min(1, (1.3 - since) * 4) : 0;
            const dent = !isStill && (shape.el.matches(':active') || shape.press < 0.99) ? shape.press : 0;
            if (!isSliding && ripple < 0.01 && dent < 0.01 && (isStill || shape.busy < 0.01))
                return null;
            const tap = [...frame.taps].reverse().find(({ x, y }) => x > shape.x && x < shape.x + shape.width && y > shape.y && y < shape.y + shape.height);
            if (tap)
                pokes.set(shape.el, [tap.x - shape.x - shape.width / 2, tap.y - shape.y - shape.height / 2]);
            if (!paint(groove.el, frame.dpr))
                return null;
            upload();
            if (slides) {
                plain.texture('u_words', texture, 5);
                drawShape(plain, frame, groove, 0);
            }
            const [x, y] = pokes.get(shape.el) ?? [0, 0];
            return { groove, lift, poke: { x, y, dent, ripple, ring: since * 15 } };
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

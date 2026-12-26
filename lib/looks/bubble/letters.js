import { SHAPE_UNIFORMS } from 'astryx-skeuomorphic/scene';
const BENT = 'data-skeu-bent';
/** Hides only the ink: the words are still there to press, find and read out. */
export const LETTERS_CSS = `[data-skeu-lit][${BENT}] .astryx-segmented-control-item { -webkit-text-fill-color: transparent !important; }`;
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
    /** Paints every label of a control. False if one has more than plain words. */
    const paint = (control, dpr) => {
        const box = control.getBoundingClientRect();
        const labels = [...control.querySelectorAll('.astryx-segmented-control-item')].map(item => {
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
            context.fillText(text.nodeValue, at.left - box.left, at.top - box.top + (at.height - up - down) / 2 + up);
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
            gl.activeTexture(gl.TEXTURE5);
            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, context.canvas);
            gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
            plain.texture('u_words', texture, 5);
            drawShape(plain, frame, groove, 0);
            const t = Math.min(1, off / 24);
            return { groove, lift: t * t * (3 - 2 * t) };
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

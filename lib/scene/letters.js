import { SHAPE_UNIFORMS } from './kit.js';
import { parseColor } from './tracker.js';
const MOVED = 'data-_skeu-moved';
/** Hides only the ink: the words are still there to press, find and read out. */
export const LETTERS_CSS = `[data-_skeu-lit][${MOVED}], [data-_skeu-lit][${MOVED}] * { -webkit-text-fill-color: transparent !important; text-shadow: none !important; }`;
/** For a shader that changes words: what they look like at a spot in the scene. */
const WORDS = /* glsl */ `
uniform sampler2D u_words;
uniform vec4 u_wordsBox; // where they are: x, y, width, height
vec4 word(vec2 scene) { return textureLod(u_words, (scene - u_wordsBox.xy) / u_wordsBox.zw, 0.); }
`;
/** Words as they are. */
const PLAIN = /* glsl */ `
${SHAPE_UNIFORMS}
${WORDS}
out vec4 color;
void main() { color = word(v_scene) * u_opacity; }`;
/** What a look's \`inscribed\` has to work with, besides \`word\`. */
const SLIDING = /* glsl */ `
${SHAPE_UNIFORMS}
${WORDS}
uniform vec4 u_piece;  // the middle of what slides, and half its size
uniform float u_moved; // 1 on the move, and 0 where it comes to rest
uniform float u_way;   // 1 while it goes right, and -1 left
uniform vec3 u_plain, u_chosen; // the colour of words beside it, and under it
out vec4 color;
/** How far in under it this is, in pixels. Less than nothing beside it. */
float under(vec2 scene) { vec2 q = u_piece.zw - abs(scene - u_piece.xy); return min(q.x, q.y); }
/** How long it has lain over this, as the pixels it has gone since. Less than nothing where it has yet to come. */
float since(vec2 scene) { return u_piece.z + (u_piece.x - scene.x) * u_way; }
/** The words at a spot, in the colour of a chosen one under the selection and a plain one beside it. */
vec4 written(vec2 scene) { return vec4(mix(u_plain, u_chosen, smoothstep(-1., 1., under(scene))), 1.) * word(scene).a; }
/** How much ink is near: 1 on a broad stroke, and less round it. */
float near(vec2 scene, float r) {
  // Read from smaller and smaller copies of the words, so that it is smooth.
  float level = log2(max(r * u_dpr * .8, 1.)), a = 0.;
  vec2 q = (scene - u_wordsBox.xy) / u_wordsBox.zw, e = r * .5 / u_wordsBox.zw;
  for (int i = 0; i < 9; i++) {
    vec2 at = vec2(float(i % 3) - 1., float(i / 3) - 1.);
    a += textureLod(u_words, q + at * e, level).a * exp2(-dot(at, at));
  }
  return a / 4.;
}
/** Paint laid over paint. Both have their alpha multiplied in. */
vec4 over(vec4 top, vec4 below) { return top + below * (1. - top.a); }
`;
/** Whether the selection of this segmented control is on its way to another place. */
const isSliding = (control) => control.style.getPropertyValue('--_segmented-lens-visibility') === 'visible';
/**
 * Text is above the canvas, where no shader can reach it. So while something
 * moves over words, or bends them, they are painted here instead, for it to draw.
 */
export function createLetters({ gl, program, drawShape }) {
    const plain = program(PLAIN);
    const context = document.createElement('canvas').getContext('2d');
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
        gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const range = document.createRange();
    let bent = new Set();
    const upload = () => {
        gl.activeTexture(gl.TEXTURE5);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, context.canvas);
        gl.generateMipmap(gl.TEXTURE_2D);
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
    /** Words a stylesheet puts in a part, such as the initials in an avatar. They are not in the page, so only those centred in an empty part can be placed. */
    const generatedIn = (part) => [part, ...part.querySelectorAll('*')].flatMap(el => {
        if (el.childNodes.length || el.offsetWidth < 2)
            return [];
        const { display, alignItems, justifyContent, visibility } = getComputedStyle(el);
        if (!display.endsWith('flex') || alignItems !== 'center' || justifyContent !== 'center' || visibility === 'hidden')
            return [];
        const style = getComputedStyle(el, '::before');
        const text = style.content.match(/^"((?:[^"\\]|\\.)*)"/)?.[1].replace(/\\(.)/g, '$1').trim();
        return text && style.position !== 'absolute' ? [{ el, style, text: style.textTransform === 'uppercase' ? text.toUpperCase() : text }] : [];
    });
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
        return seen;
    };
    /** Paints every word of a part. False if there are none, or not all can be. */
    const paint = (control, dpr) => {
        const box = control.getBoundingClientRect();
        if (Math.max(box.width, box.height) * dpr > 4096)
            return false;
        const words = wordsOf(control);
        const generated = words && generatedIn(control);
        if (!words || !(words.length + generated.length))
            return false;
        const { canvas } = context;
        // Setting the size also wipes it.
        canvas.width = Math.max(1, Math.round(box.width * dpr));
        canvas.height = Math.max(1, Math.round(box.height * dpr));
        context.scale(canvas.width / box.width, canvas.height / box.height);
        context.textBaseline = 'alphabetic';
        // A bubble in mid-bounce is stretched, and its words with it.
        const [across, along] = [box.width / (control.offsetWidth || box.width), box.height / (control.offsetHeight || box.height)];
        const dress = (style) => {
            context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
            if ('letterSpacing' in context)
                context.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
            context.direction = style.direction;
            context.textAlign = 'left';
            context.fillStyle = style.color;
        };
        for (const { el, style, text } of generated) {
            dress(style);
            const at = el.getBoundingClientRect(), { width, fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = context.measureText(text);
            context.save();
            context.translate(at.left + at.width / 2 - box.left, at.top + at.height / 2 - box.top);
            context.scale(across, along);
            context.fillText(text, -width / 2, (up - down) / 2);
            context.restore();
        }
        for (const { node, el, from, to } of words) {
            const style = getComputedStyle(el);
            dress(style);
            range.setStart(node, from);
            range.setEnd(node, to);
            const at = range.getBoundingClientRect();
            const line = node.nodeValue.slice(from, to).trim();
            const text = style.textTransform === 'uppercase' ? line.toUpperCase() : line;
            const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = context.measureText(text);
            context.save();
            context.translate(at.left - box.left, at.top - box.top);
            context.scale(across, along);
            context.fillText(text, 0, (at.height / along - up - down) / 2 + up);
            context.restore();
        }
        return true;
    };
    const show = (moving) => {
        for (const el of bent)
            if (!moving.has(el))
                el.removeAttribute(MOVED);
        for (const el of moving)
            if (!bent.has(el))
                el.setAttribute(MOVED, '');
        bent = moving;
    };
    return {
        texture,
        /** The control a selection slides in, and how far it has yet to go to its place there. Null for anything else, and while it is at rest. */
        slideOf(shape) {
            const groove = shape.target === 'segmented-control-item' ? shape.parent : null;
            if (!groove || !isSliding(groove.el))
                return null;
            return { groove, off: shape.el.getBoundingClientRect().left - groove.el.getBoundingClientRect().left - (shape.x - groove.x) };
        },
        /** Paints the words of a part, to be read from `texture`. False if there are none, or not all can be. */
        load(shape, dpr) {
            if (!paint(shape.el, dpr))
                return false;
            upload();
            return true;
        },
        /** Draws the words last loaded, as they are. */
        lay(frame, shape) {
            plain.texture('u_words', texture, 5);
            plain.set({ u_wordsBox: [shape.x, shape.y, shape.width, shape.height] });
            drawShape(plain, frame, shape, 0);
        },
        /** Hides the real words of these parts, and hands every other its own back. */
        show,
        dispose: () => bent.forEach(el => el.removeAttribute(MOVED)),
    };
}
/**
 * Draws the words of a segmented control while its selection slides over them, the
 * way its look says.
 */
export function createInscriber(kit, inscribe) {
    const letters = createLetters(kit);
    const ink = kit.program(`${SLIDING}${inscribe}\nvoid main() { color = inscribed(v_scene) * u_opacity; }`);
    /** Where each selection was, and which way it goes, eased so that nothing jumps where it turns back. */
    const ways = new WeakMap();
    return {
        /** Call when everything else is drawn. */
        draw(frame) {
            const moving = new Set();
            for (const shape of frame.shapes) {
                const slide = letters.slideOf(shape);
                // A picture in the words has colours of its own.
                if (!slide)
                    ways.delete(shape.parent?.el ?? shape.el);
                if (!slide || shape.isDisabled || /\p{Extended_Pictographic}/u.test(slide.groove.el.textContent) || !letters.load(slide.groove, frame.dpr))
                    continue;
                const { groove, off } = slide;
                const colorOf = (isOn) => {
                    const item = [...groove.el.querySelectorAll('.astryx-segmented-control-item')].find(el => el.matches('[aria-checked="true"]') === isOn);
                    return item ? parseColor(getComputedStyle(item).color) : null;
                };
                const [plain, chosen] = [colorOf(false), colorOf(true)];
                if (!plain || !chosen)
                    continue;
                const t = frame.reducesMotion ? 0 : Math.min(1, Math.abs(off) / 26);
                const last = ways.get(groove.el);
                const by = last ? shape.x - last.x : off;
                const goal = Math.abs(by) > 0.2 ? Math.sign(by) : last?.goal ?? 1;
                const way = last ? last.way + (goal - last.way) * (1 - Math.exp(-frame.dt / 0.07)) : goal;
                ways.set(groove.el, { x: shape.x, way, goal });
                ink.texture('u_words', letters.texture, 5);
                ink.set({
                    u_wordsBox: [groove.x, groove.y, groove.width, groove.height],
                    u_piece: [shape.x + shape.width / 2, shape.y + shape.height / 2, shape.width / 2, shape.height / 2],
                    u_moved: t * t * (3 - 2 * t), u_way: way, u_plain: plain.slice(0, 3), u_chosen: chosen.slice(0, 3),
                });
                kit.drawShape(ink, frame, groove, 0);
                moving.add(groove.el);
            }
            letters.show(moving);
        },
        dispose: letters.dispose,
    };
}

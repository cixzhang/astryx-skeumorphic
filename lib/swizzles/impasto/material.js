import { createPresses } from './press.js';
import { DAB, DRAG, GROUND, LIGHT, SCRAPE, SCRATCH, SHOW, SLAB, STROKE } from './shaders.js';
import { brushGround } from './tile.js';
/** How far past its own box a part's paint can reach, in CSS pixels. */
const SPILL = 5;
/** How far light and shadow reach from there. */
const REACH = 11;
/** Tallest strip painted at once, in canvas pixels, to keep the buffers small. */
const STRIP = 1024;
const BUTTON = [3.7, 0.85, 1, 1];
const LOADS = {
    'kbd-key': [2, 0.35, 0.8, 0.4],
    'segmented-control-item': [2.4, 0.6, 0.9, 0.8],
    'pagination-item': [2.4, 0.6, 0.9, 0.6],
    'calendar-day': [2.2, 0.5, 0.9, 0],
    'calendar-range': [0.7, 0.4, 0.5, 0],
    'tab-indicator': [1.9, 0.7, 0.7, 1],
    badge: [1, 0.3, 0.7, 0.3],
    token: [1, 0.3, 0.7, 0.3],
};
/** The dabs that are not knobs: how thick, and how much the bristles show. */
const DABS = { 'status-dot': [1.4, 1], avatar: [1.5, 0.4] };
/** How deep things are scraped, in CSS pixels. */
const DEPTHS = {
    'slider-track': 2.6, 'progress-bar-track': 2.4, 'step-bar': 2.2, switch: 2.8, card: 1.5,
};
const CARD = 1.7;
const touches = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const join = (a, b) => ({
    left: Math.min(a.left, b.left), top: Math.min(a.top, b.top),
    right: Math.max(a.right, b.right), bottom: Math.max(a.bottom, b.bottom),
});
const area = (box) => (box.right - box.left) * (box.bottom - box.top);
/** The same part, drawn in from its edge by `gap` all round. */
const inset = (shape, gap) => ({
    ...shape,
    x: shape.x + gap, y: shape.y + gap,
    width: Math.max(0, shape.width - 2 * gap), height: Math.max(0, shape.height - 2 * gap),
    radii: shape.radii.map(r => Math.max(0, r - gap)),
});
/** How much of a step's bar is full, from 0 to 1, while Core animates it. */
const stepFill = ({ el }) => {
    const { transform } = getComputedStyle(el, '::before');
    return transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).a;
};
/**
 * Oil paint. The page is painted into two buffers, pigment and height, then
 * lit into a picture that is kept: only what changed is painted again.
 */
export const oil = kit => {
    const { gl, program, bindScreen, drawView, drawShape } = kit;
    // Height needs finer steps than 8 bits. Without them the CSS look serves.
    if (!gl.getExtension('EXT_color_buffer_float'))
        throw new Error('Impasto needs float buffers');
    const ground = program(GROUND);
    const slab = program(SLAB);
    const stroke = program(STROKE);
    const scrape = program(SCRAPE);
    const drag = program(DRAG);
    const dab = program(DAB);
    const scratch = program(SCRATCH);
    const light = program(LIGHT);
    const show = program(SHOW);
    const [hues, marks] = brushGround(kit);
    const presses = createPresses();
    /** A framebuffer over textures of these formats. */
    const buffer = (...formats) => {
        const handle = gl.createFramebuffer();
        const textures = formats.map(() => gl.createTexture());
        let [width, height] = [0, 0];
        return {
            textures,
            bind(w, h) {
                gl.bindFramebuffer(gl.FRAMEBUFFER, handle);
                // Room to spare, as the canvas grows and shrinks at the ends of a page.
                if (w === width && h <= height)
                    return;
                [width, height] = [w, Math.ceil(h / 512) * 512];
                textures.forEach((texture, i) => {
                    gl.activeTexture(gl.TEXTURE0);
                    gl.bindTexture(gl.TEXTURE_2D, texture);
                    const [format, type] = formats[i] === gl.RGBA8 ? [gl.RGBA, gl.UNSIGNED_BYTE] : [gl.RG, gl.HALF_FLOAT];
                    gl.texImage2D(gl.TEXTURE_2D, 0, formats[i], width, height, 0, format, type, null);
                    for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
                        gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
                    for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
                        gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
                    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, texture, 0);
                });
                gl.drawBuffers(textures.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
            },
        };
    };
    const wet = buffer(gl.RGBA8, gl.RG16F);
    /** The finished picture, and a second one to slide it into as the page scrolls. */
    let picture = buffer(gl.RGBA8);
    let spare = buffer(gl.RGBA8);
    /** Paints every part that reaches into `frame.view`, from the canvas up. */
    const paint = (frame) => {
        const accent = frame.token('--color-accent');
        const empty = frame.token('--skeu-well');
        const rgb = (color) => color.slice(0, 3);
        gl.disable(gl.BLEND);
        ground.texture('u_hues', hues, 0);
        ground.texture('u_marks', marks, 1);
        ground.set({
            u_ground: rgb(frame.ground),
            u_a: rgb(frame.token('--skeu-wash-a')),
            u_b: rgb(frame.token('--skeu-wash-b')),
        });
        drawView(ground, frame);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        /** How high the top of each part stands. */
        const levels = new Map();
        let track = null;
        slab.set({ u_accent: rgb(accent) });
        const load = ([u_high, u_grain, u_lip, u_ragged], u_base, u_flat = 0, u_touch = [0, 0, 0]) => stroke.set({ u_high, u_grain, u_lip, u_ragged, u_base, u_flat, u_touch });
        for (const shape of frame.shapes) {
            const { kind, target } = shape;
            const base = levels.get(shape.parent?.id ?? 0) ?? 0.3;
            if (target === 'card' || target === 'banner' || target === 'chat-message-bubble') {
                if (kind === 'sheet') {
                    levels.set(shape.id, base + CARD + 0.5);
                    slab.set({ u_base: base, u_high: CARD });
                    drawShape(slab, frame, shape, SPILL);
                    continue;
                }
            }
            if (kind === 'well') {
                const deep = DEPTHS[target] ?? 1.6;
                levels.set(shape.id, base - deep);
                if (target === 'slider-track')
                    track = shape;
                const isMark = target === 'checkbox-indicator' || target === 'radio-indicator';
                scrape.set({ u_base: base, u_high: deep });
                drawShape(scrape, frame, isMark || target === 'switch' ? { ...shape, color: empty } : shape, SPILL);
                if (isMark && shape.on > 0.01) {
                    // Ticked: a touch of paint is pressed into it and spreads to the edge.
                    const gap = 1.2 + (1 - shape.on) * shape.width * 0.4;
                    const spot = { ...inset(shape, gap), color: accent, opacity: shape.opacity * Math.min(1, shape.on * 3) };
                    load([2.7, 0.7, 0.9, 0], base - deep);
                    drawShape(stroke, frame, spot, SPILL);
                }
                const full = target === 'switch' ? 1 : target === 'step-bar' ? stepFill(shape) : 0;
                if (target === 'switch' ? shape.on > 0.01 : full > 0.01) {
                    const run = inset({ ...shape, color: accent }, 1.4);
                    drag.set({ u_base: base - deep, u_high: 1.7 });
                    drawShape(drag, frame, { ...run, width: run.width * full, opacity: run.opacity * (target === 'switch' ? shape.on : 1) }, SPILL);
                }
            }
            else if (kind === 'fill') {
                const groove = target === 'slider-fill' ? track : shape.parent;
                if (!groove)
                    continue;
                const left = Math.max(shape.x, groove.x + 1.4);
                const right = Math.min(shape.x + shape.width, groove.x + groove.width - 1.4);
                const height = groove.height - 2.8;
                if (right - left < 1)
                    continue;
                const r = Math.min(height, right - left) / 2;
                drag.set({ u_base: levels.get(groove.id) ?? base, u_high: 3 });
                drawShape(drag, frame, { ...shape, x: left, width: right - left, y: groove.y + 1.4, height, radii: [r, r, r, r] }, SPILL);
            }
            else if (kind === 'knob' || target in DABS) {
                const { flat } = presses.of(shape);
                const [u_high, u_grain] = DABS[target] ?? [4.6, 1];
                dab.set({ u_base: base, u_high, u_grain, u_flat: flat });
                drawShape(dab, frame, shape, SPILL);
            }
            else if (target === 'divider' || target === 'tab-list') {
                levels.set(shape.id, base);
                scratch.set({ u_base: base });
                // Tabs stand on a line scratched along the bottom of their strip.
                const line = target === 'divider' ? shape : { ...shape, y: shape.y + shape.height - 1, height: 1 };
                drawShape(scratch, frame, line, SPILL);
            }
            else {
                const { flat, x, y, dent } = presses.of(shape);
                const how = LOADS[target] ?? BUTTON;
                levels.set(shape.id, base + how[0] * 0.8);
                load(shape.isDisabled ? [how[0] * 0.35, how[1] * 0.5, how[2], how[3]] : how, base, flat, [x, y, dent]);
                drawShape(stroke, frame, shape, SPILL);
            }
        }
    };
    /** Everything about a part that shows, to tell whether it has changed. */
    const describe = (shape) => {
        const { flat, x, y, dent } = presses.of(shape);
        const { press, hover, on, opacity, isDisabled, radii, color, target } = shape;
        return [
            ...[shape.x, shape.y, shape.width, shape.height, ...radii].map(v => v.toFixed(2)),
            color, press.toFixed(2), hover.toFixed(2), on.toFixed(2), opacity.toFixed(2), isDisabled,
            flat.toFixed(3), dent.toFixed(3), dent && x, dent && y,
            target === 'step-bar' ? stepFill(shape).toFixed(3) : '',
        ].join();
    };
    let known = new Map();
    /** What the kept picture shows. */
    let shown = { place: '', y: 0, height: 0 };
    /** Paints and lights one rectangle of the picture, given in canvas pixels. */
    const refresh = (frame, box) => {
        const { view, dpr } = frame;
        const { drawingBufferWidth: width, drawingBufferHeight: height } = gl;
        const margin = Math.ceil(REACH * dpr);
        for (let top = box.top; top < box.bottom; top += STRIP) {
            const bottom = Math.min(top + STRIP, box.bottom);
            const [w, h] = [box.right - box.left + 2 * margin, bottom - top + 2 * margin];
            wet.bind(width + 2 * margin, STRIP + 2 * margin);
            gl.viewport(0, 0, w, h);
            gl.disable(gl.SCISSOR_TEST);
            paint({ ...frame, view: {
                    x: view.x + (box.left - margin) / dpr, y: view.y + (top - margin) / dpr, width: w / dpr, height: h / dpr,
                } });
            picture.bind(width, height);
            gl.viewport(0, 0, width, height);
            gl.enable(gl.SCISSOR_TEST);
            gl.scissor(box.left, height - bottom, box.right - box.left, bottom - top);
            gl.disable(gl.BLEND);
            light.texture('u_pigment', wet.textures[0], 0);
            light.texture('u_relief', wet.textures[1], 1);
            light.set({
                u_offset: [margin - box.left, bottom + margin - height],
                u_scene: [frame.sceneWidth, frame.sceneHeight],
            });
            drawView(light, frame);
            gl.disable(gl.SCISSOR_TEST);
        }
    };
    const copy = (from, frame, shift) => {
        gl.disable(gl.BLEND);
        show.texture('u_picture', from, 0);
        show.set({ u_shift: [0, shift] });
        drawView(show, frame);
    };
    const draw = (given) => {
        const isMoving = presses.update(given);
        const { view, dpr } = given;
        const { drawingBufferWidth: width, drawingBufferHeight: height } = gl;
        // Only cards that can be picked answer the pointer. The rest are `:active`
        // too, whenever something on them is.
        const frame = { ...given, shapes: given.shapes.map(shape => shape.kind === 'sheet' && !shape.el.matches('.astryx-selectable-card,.astryx-clickable-card') ? { ...shape, hover: 0, press: 0 } : shape) };
        const whole = { left: 0, top: 0, right: width, bottom: height };
        const stale = [];
        const place = [width, dpr, view.x, frame.sceneWidth, frame.sceneHeight, frame.isDark, frame.ground, frame.token('--color-accent'), frame.token('--skeu-well')].join();
        const isSlid = view.y !== shown.y || height !== shown.height;
        const shift = (view.y - shown.y) * dpr;
        const by = Math.round(shift);
        if (place !== shown.place || Math.abs(shift - by) > 0.001 || Math.abs(by) > shown.height * 0.7)
            stale.push(whole);
        else if (isSlid) {
            // Scrolled: slide what is there, and paint only the strips that came in.
            spare.bind(width, height);
            gl.viewport(0, 0, width, height);
            gl.disable(gl.SCISSOR_TEST);
            copy(picture.textures[0], frame, shown.height - height - by);
            [picture, spare] = [spare, picture];
            if (by < 0)
                stale.push({ ...whole, bottom: Math.min(-by, height) });
            if (shown.height - by < height)
                stale.push({ ...whole, top: shown.height - by });
        }
        const next = new Map();
        const spread = SPILL + REACH;
        const mark = (box) => {
            const cut = {
                left: Math.max(0, Math.floor((box.left - spread - view.x) * dpr)),
                top: Math.max(0, Math.floor((box.top - spread - view.y) * dpr)),
                right: Math.min(width, Math.ceil((box.right + spread - view.x) * dpr)),
                bottom: Math.min(height, Math.ceil((box.bottom + spread - view.y) * dpr)),
            };
            if (cut.right > cut.left && cut.bottom > cut.top)
                stale.push(cut);
        };
        for (const shape of frame.shapes) {
            const key = describe(shape);
            const box = { left: shape.x, top: shape.y, right: shape.x + shape.width, bottom: shape.y + shape.height };
            const old = known.get(shape.id);
            next.set(shape.id, { key, box });
            if (old?.key === key)
                continue;
            if (old)
                mark(old.box);
            mark(box);
        }
        for (const [id, { box }] of known)
            if (!next.has(id))
                mark(box);
        known = next;
        shown = { place, y: view.y, height };
        if (!stale.length && !isSlid)
            return isMoving;
        // Rectangles that meet become one, so nothing is painted twice.
        const boxes = [];
        for (let box of stale) {
            for (let i = 0; i < boxes.length; i++) {
                if (!touches(box, boxes[i]))
                    continue;
                box = join(box, boxes.splice(i, 1)[0]);
                i = -1;
            }
            boxes.push(box);
        }
        if (boxes.reduce((sum, box) => sum + area(box), 0) > 0.7 * area(whole))
            refresh(frame, whole);
        else
            boxes.forEach(box => refresh(frame, box));
        bindScreen();
        copy(picture.textures[0], frame, 0);
        return isMoving;
    };
    return { draw };
};

import { paintBow } from './bow.js';
import { createFoil, FOIL_INSET } from './foil.js';
import { createLights } from './lights.js';
import { createRibbons } from './ribbons.js';
import { BAUBLE, BOKEH, BOW_FRAGMENT, BAND, COPY, CRUMB, DENT, EYELET, GROUND, KEY, LAID, PARCEL, SNOWCAP, STAMP, TAG } from './shaders.js';
import { createSnow } from './snow.js';
/** Half the width of the eyelet in a gift tag. */
const EYELET_R = 7;
/** And in the small tag under a field. */
const SMALL_EYELET_R = 4.5;
/** How far each kind of key stands above the surface, in CSS pixels. */
const HEIGHTS = { button: 4, 'toggle-button': 4, 'kbd-key': 2, 'segmented-control-item': 1.5, 'pagination-item': 2 };
/** How thick a parcel is. */
const DEEP = 7;
/** Pictures a second while only the lamps move. */
const LAMP_RATE = 15;
const toLinear = (c) => c.slice(0, 3).map(v => (v < 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
const isNear = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 0.2;
const isMark = ({ target }) => target === 'checkbox-indicator' || target === 'radio-indicator';
/** What is left of a key's travel, read from the transform that moves it. */
function heightOf(shape) {
    const full = HEIGHTS[shape.target] ?? 2;
    if (shape.isDisabled)
        return 0.8;
    if (full < 4)
        return full * (1 - 0.8 * shape.press);
    const { transform } = getComputedStyle(shape.el);
    return transform === 'none' ? full : full - new DOMMatrixReadOnly(transform).m42;
}
/** The same shape, drawn in by `gap` on every side and so with rounder corners less. */
function within(shape, gap, opacity = 1) {
    return {
        ...shape,
        x: shape.x + gap, y: shape.y + gap, width: Math.max(0, shape.width - 2 * gap), height: Math.max(0, shape.height - 2 * gap),
        radii: shape.radii.map(r => Math.max(0, r - gap)),
        opacity: shape.opacity * opacity,
    };
}
/** How far in from its end a badge's hole is. The theme keeps room for it. */
const CHIP_HOLE = 8;
/**
 * Wrapped gifts: by day lying in fresh snow, by night in a room lit by a few
 * strings of lamps far behind them. Satin ribbon and gilded glass lead; heavy
 * matte paper keeps quiet under the words.
 */
export const gifts = kit => {
    const { gl, program, bindScreen, drawView, drawShape } = kit;
    const ground = program(GROUND);
    const bokeh = program(BOKEH);
    const copy = program(COPY);
    const parcel = program(PARCEL);
    const key = program(KEY);
    const dent = program(DENT);
    const laid = program(LAID);
    const band = program(BAND);
    const bow = program(BOW_FRAGMENT);
    const bauble = program(BAUBLE);
    const snowcap = program(SNOWCAP);
    const crumb = program(CRUMB);
    const stamp = program(STAMP);
    const eyelet = program(EYELET);
    const tag = program(TAG);
    const lit = [ground, parcel, key, dent, laid, band, bow, bauble, snowcap, crumb, stamp, eyelet, tag];
    const picture = paintBow(kit);
    const ribbons = createRibbons();
    const lights = createLights();
    const snow = createSnow();
    const foil = createFoil();
    const inks = new WeakMap();
    /**
     * Everything but the ground, kept as a picture. While only the lamps behind
     * it breathe, it is laid down again as it is.
     */
    const layer = gl.createTexture();
    const layerBuffer = gl.createFramebuffer();
    let layerSize = '';
    let layerFor = '';
    let drawnAt = 0;
    let isCold = true;
    const bindLayer = () => {
        const [width, height] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
        gl.bindFramebuffer(gl.FRAMEBUFFER, layerBuffer);
        if (layerSize !== `${width}x${height}`) {
            layerSize = `${width}x${height}`;
            gl.activeTexture(gl.TEXTURE1);
            gl.bindTexture(gl.TEXTURE_2D, layer);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
            for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
                gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST);
            for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
                gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, layer, 0);
        }
        gl.viewport(0, 0, width, height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
    };
    const drawBauble = (frame, shape) => {
        bauble.set({ u_cap: shape.target === 'slider-thumb', u_gilt: true });
        drawShape(bauble, frame, shape, shape.width * 0.8 + 3);
    };
    /** At night the accent is gold, and what wears it is wrapped in foil. */
    const isGiltKey = (frame, { color }) => frame.isDark && isNear(color, frame.token('--color-accent'));
    /** The ink of a ticked mark, kept for while it fades out. */
    const inkOf = (shape) => {
        if (shape.el.matches('[data-checked]'))
            inks.set(shape.el, shape.color);
        return inks.get(shape.el) ?? shape.color;
    };
    const drawTick = (frame, shape) => {
        key.set({ u_height: 0.6, u_full: 0.6 });
        drawShape(key, frame, { ...within(shape, 2 + (1 - shape.on) * 6, Math.min(1, shape.on * 2)), color: inkOf(shape), press: 0 }, 6);
    };
    const drawKey = (frame, shape) => {
        key.set({ u_height: heightOf(shape), u_full: HEIGHTS[shape.target] ?? 2 });
        drawShape(key, frame, shape, 16);
        const heaped = snow.on(shape);
        if (heaped > 0.01) {
            snowcap.set({ u_amount: heaped, u_deepest: 3.4, u_seed: ribbons.seed(shape.el) % 97 });
            drawShape(snowcap, frame, shape, 8);
        }
    };
    const drawLaid = (frame, shape, groove, isCut, isGold = false) => {
        const inner = within(groove, 1.5);
        const left = Math.max(shape.x, inner.x);
        const right = Math.min(shape.x + shape.width, inner.x + inner.width);
        if (right - left < 0.5)
            return;
        // Progress is ribbon coming off its roll. A slider has a bauble at that end.
        const roll = shape.target === 'progress-bar-fill' ? Math.min(inner.height * 0.62, (right - left) / 2) : 0;
        laid.set({
            u_groove: [inner.x + inner.width / 2, inner.y + inner.height / 2, inner.width / 2, inner.height / 2],
            u_grooveRadius: Math.min(inner.radii[0], inner.height / 2), u_cut: isCut, u_roll: roll, u_goldOnly: isGold,
        });
        drawShape(laid, frame, { ...shape, x: left, y: inner.y, width: right - left, height: inner.height }, roll ? 8 : 4);
    };
    const drawParts = (frame) => {
        const { shapes, isDark } = frame;
        const hollow = frame.token('--color-background-muted');
        const filled = frame.token('--skeu-fill');
        const dye = toLinear(frame.token('--skeu-satin'));
        const inSnow = (shape) => !isDark && !shape.parent && frame.isPage;
        /** A dent shows the floor of its own paper; straight on the ground, of the snow. */
        const floorOf = (shape) => {
            if (!shape.parent)
                return hollow;
            if (!isMark(shape) && shape.target !== 'switch')
                return shape.color;
            const [r, g, b] = shape.parent.color;
            const k = r + g + b > 1.5 ? 0.92 : 0.56;
            return [r * k, g * k, b * k, 1];
        };
        let track = null;
        for (const shape of shapes) {
            if (shape.target === 'chip') {
                // One of no colour is cut from the same paper as the keys.
                const said = shape.el.dataset.color ?? shape.el.dataset.variant ?? 'default';
                tag.set({ u_isRtl: shape.el.matches(':dir(rtl)'), u_cut: Math.min(6, shape.height * 0.28), u_hole: CHIP_HOLE });
                drawShape(tag, frame, /default|neutral|gray/.test(said) ? { ...shape, color: frame.token('--skeu-key') } : shape, 8);
            }
            else if (shape.kind === 'sheet') {
                // Nothing shows past a dialog's edge, so its side is drawn within.
                const side = ribbons.sideOf(shape);
                const face = side ? { ...shape, height: shape.height - side } : shape;
                const deep = side || (shape.target === 'banner' ? 4 : DEEP);
                if (shape.target === 'field-status') {
                    tag.set({ u_isRtl: shape.el.matches(':dir(rtl)'), u_cut: 8, u_hole: 0 });
                    drawShape(tag, frame, face, 8);
                }
                else {
                    parcel.set({ u_deep: deep });
                    drawShape(parcel, frame, face, 34);
                }
                const tied = ribbons.find(shape);
                if (tied) {
                    const seed = (tied.seed * 7.31) % 50;
                    // The band's own shape: as wide as it needs, as tall as the parcel.
                    const strip = { ...face, x: tied.x - tied.width / 2, width: tied.width, radii: [0, 0, 0, 0] };
                    band.set({ u_dye: dye, u_width: tied.width, u_deep: deep, u_bow: tied.bow ? tied.bow.y - shape.y : -99, u_seed: seed });
                    drawShape(band, frame, strip, 9);
                }
                if (shape.target === 'toast' || shape.target === 'field-status') {
                    // Where the theme has kept room for it.
                    const style = getComputedStyle(shape.el);
                    const inset = parseFloat(style.getPropertyValue('--skeu-eyelet'));
                    if (inset) {
                        const x = style.direction === 'rtl' ? shape.x + shape.width - inset : shape.x + inset;
                        const r = shape.target === 'toast' ? EYELET_R : SMALL_EYELET_R;
                        eyelet.set(foil.room(shape));
                        drawShape(eyelet, frame, { ...shape, x: x - r, y: shape.y + shape.height / 2 - r, width: 2 * r, height: 2 * r }, 5);
                    }
                }
            }
            else if (shape.kind === 'well') {
                if (shape.target === 'slider-track')
                    track = shape;
                const isSwitch = shape.target === 'switch';
                const isSlot = shape.height < 30;
                dent.set({ u_deep: shape.target === 'card' ? 4 : isSlot ? 2.6 : 3, u_inSnow: inSnow(shape) ? (shape.height > 60 ? 1 : 0.4) : 0 });
                drawShape(dent, frame, { ...shape, color: floorOf(shape), on: 0 }, 6);
                if (shape.on > 0.01) {
                    if (isSwitch)
                        drawLaid(frame, { ...shape, color: filled, opacity: shape.opacity * shape.on }, shape, false);
                    else if (shape.target === 'checkbox-indicator' && !isGiltKey(frame, { ...shape, color: inkOf(shape) }))
                        drawTick(frame, shape);
                }
            }
            else if (shape.kind === 'fill') {
                const groove = shape.target === 'slider-fill' ? track : shape.parent;
                if (groove)
                    drawLaid(frame, shape.target === 'progress-bar-fill' ? shape : { ...shape, color: filled }, groove, true);
            }
            else if (shape.kind === 'key' && !isGiltKey(frame, shape))
                drawKey(frame, shape);
        }
        // Bows last: a loop may reach past its parcel.
        for (const shape of shapes) {
            const tied = shape.kind === 'sheet' && ribbons.find(shape);
            if (!tied || !tied.bow)
                continue;
            const { x, y, unit } = tied.bow;
            const box = ribbons.pictureOf(x, y, unit);
            bow.texture('u_bow', picture, 2);
            bow.set({ u_box: box, u_dye: dye });
            drawShape(bow, frame, { ...shape, x: box[0], y: box[1], width: box[2], height: box[3] }, 10);
        }
    };
    /**
     * Everything gold goes on last and is never kept: it changes with every step
     * of a scroll. All of it mirrors the same room, so all of it lights together.
     */
    const drawGold = (frame) => {
        key.set({ u_gilt: true });
        for (const shape of frame.shapes) {
            if (shape.kind !== 'sheet' || !foil.has(shape))
                continue;
            // One that can be chosen is stamped when it is.
            const opacity = shape.el.hasAttribute('data-selected') ? shape.on : 1;
            if (opacity <= 0.01)
                continue;
            stamp.set(foil.room(shape));
            drawShape(stamp, frame, within(shape, FOIL_INSET, opacity), 3);
        }
        for (const shape of frame.shapes) {
            if (shape.kind === 'sheet')
                continue;
            const room = foil.room(shape);
            for (const each of [bauble, key, laid])
                each.set(room);
            if (shape.kind === 'knob')
                drawBauble(frame, shape);
            else if (shape.kind === 'key') {
                if (isGiltKey(frame, shape))
                    drawKey(frame, shape);
            }
            else if (shape.target === 'progress-bar-fill') {
                if (shape.parent)
                    drawLaid(frame, shape, shape.parent, true, true);
            }
            else if (shape.target === 'radio-indicator' && shape.on > 0.01) {
                const grown = within(shape, 2 + (1 - shape.on) * shape.width * 0.3, Math.min(1, shape.on * 2));
                drawBauble(frame, { ...grown, color: frame.token('--skeu-knob') });
            }
            else if (shape.target === 'checkbox-indicator' && shape.on > 0.01 && isGiltKey(frame, { ...shape, color: inkOf(shape) }))
                drawTick(frame, shape);
        }
        key.set({ u_gilt: false });
        for (const { x, y, radius, fade } of snow.crumbs()) {
            crumb.set({
                u_view: [frame.view.x, frame.view.y, frame.view.width, frame.view.height],
                u_quad: [x - radius - 3, y - radius - 3, 2 * radius + 7, 2 * radius + 7], u_center: [x, y], u_radius: radius, u_fade: fade,
            });
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
    };
    return {
        draw(frame) {
            const hasFoilMoved = foil.update(frame);
            ribbons.update(frame);
            const isSnowMoving = frame.isPage && snow.update(frame);
            const isGlowing = frame.isPage && lights.update(frame);
            const { view, shapes } = frame;
            const place = [view.x, view.y, view.width, view.height, frame.dpr, frame.isDark, frame.ground].join();
            let sum = 0;
            for (const { x, y, width, height, press, hover, focus, on, opacity, color, id, busy, rounds } of shapes) {
                sum += (59 * busy * (1 + rounds) + x + 3 * y + 7 * width + 11 * height + 97 * press + 53 * hover + 31 * focus + 89 * on + 71 * opacity + 41 * color[0] + 37 * color[1] + 43 * color[2]) * (1 + (id % 13));
            }
            const parts = [place, shapes.length, sum.toFixed(2), ribbons.version()].join();
            const isStill = parts === layerFor && !isSnowMoving;
            // The lamps change so slowly that a few pictures a second are plenty.
            // Between them the last one stays up.
            const clock = performance.now();
            if (frame.canKeep && isStill && isGlowing && !hasFoilMoved && clock - drawnAt < 1000 / LAMP_RATE)
                return 'kept';
            drawnAt = clock;
            for (const each of lit)
                each.set({ u_sceneWidth: frame.sceneWidth, u_night: frame.isDark });
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            if (!isStill) {
                layerFor = parts;
                bindLayer();
                if (isCold) {
                    // Drivers finish building a shader the first time it draws. Do that
                    // now, under the first picture, and not at the first press.
                    isCold = false;
                    for (const each of [...lit, bokeh]) {
                        each.set({ u_view: [0, 0, 1, 1], u_quad: [2, 2, 0.1, 0.1] });
                        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
                    }
                }
                drawParts(frame);
            }
            bindScreen();
            gl.disable(gl.BLEND);
            ground.set({ u_ground: frame.ground.slice(0, 3) });
            drawView(ground, frame);
            gl.enable(gl.BLEND);
            if (frame.isDark && frame.isPage) {
                for (const { x, y, radius, tint, glow } of lights.lamps(frame)) {
                    const reach = radius * 2.4;
                    bokeh.set({
                        u_view: [view.x, view.y, view.width, view.height],
                        u_quad: [x - reach, y - reach, 2 * reach, 2 * reach], u_center: [x, y], u_tint: tint, u_radius: radius, u_glow: glow,
                    });
                    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
                }
            }
            copy.texture('u_picture', layer, 1);
            drawView(copy, frame);
            drawGold(frame);
            return isGlowing || isSnowMoving;
        },
        dispose() {
            foil.dispose();
            gl.deleteTexture(layer);
            gl.deleteTexture(picture);
            gl.deleteFramebuffer(layerBuffer);
        },
    };
};

import { createGive, GIVE } from './give.js';
import { GROUND, KNOB, SCOOP, SLAB } from './shaders.js';
const rgb = (color) => color.slice(0, 3);
const mix = (a, b, t) => [0, 1, 2, 3].map(i => a[i] + (b[i] - a[i]) * t);
/** Its colour after a longer way through it: what it soaks up, it soaks up twice. */
const deeper = ([r, g, b, a], by = 1.5) => {
    const top = Math.max(r, g, b, 0.01);
    return [r, g, b, a].map((v, i) => (i === 3 ? a : top * 0.93 * (v / top) ** by));
};
const isMark = ({ target }) => target === 'checkbox-indicator' || target === 'radio-indicator';
const isCardKey = ({ el, target }) => target === 'card' && el.matches('.astryx-selectable-card,.astryx-clickable-card');
const inset = (shape, by) => ({
    ...shape,
    x: shape.x + by, y: shape.y + by, width: Math.max(0, shape.width - 2 * by), height: Math.max(0, shape.height - 2 * by),
    radii: shape.radii.map(r => Math.max(0, r - by)),
});
/** Enamel lying in a groove, with a little of the groove showing round it. */
function inGroove(shape, groove) {
    const gap = Math.min(2, groove.height * 0.2);
    const left = Math.max(shape.x, groove.x + gap);
    const right = Math.min(shape.x + shape.width, groove.x + groove.width - gap);
    const height = groove.height - 2 * gap;
    const width = Math.max(0, right - left);
    const r = Math.min(height, width) / 2;
    return { ...shape, x: left, y: groove.y + gap, width, height, radii: [r, r, r, r] };
}
/** How much of a step's bar is full, from 0 to 1, while Core animates it. */
function stepFill({ el }) {
    const { transform } = getComputedStyle(el, '::before');
    return transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).a;
}
/**
 * Each day has its own piece of the band between two dates. Joined up, a week
 * of it is one hollow, with no seams.
 */
function joinBands(shapes) {
    const out = [];
    let band = null;
    for (const shape of shapes) {
        if (shape.target !== 'calendar-range') {
            out.push(shape);
            continue;
        }
        if (band && Math.abs(band.y - shape.y) < 1 && Math.abs(band.x + band.width - shape.x) < 4) {
            band.width = shape.x + shape.width - band.x;
            band.radii = [band.radii[0], shape.radii[1], shape.radii[2], band.radii[3]];
        }
        else
            out.push((band = { ...shape }));
    }
    return out;
}
/** Soft butter in slabs and pats, and blue enamel where something is chosen. */
export const butter = ({ gl, program, bindScreen, drawView, drawShape }) => {
    const ground = program(GROUND);
    const slab = program(SLAB);
    const scoop = program(SCOOP);
    const knob = program(KNOB);
    const give = createGive();
    const drawSlab = (frame, shape, look) => {
        const { wall, round, side, soft = 1, shade = 1, clear = soft, spread = 0, dent = [0, 0, 0], line = [0, 0, 0, 0], lineWidth = 1.5 } = look;
        const [tl, tr, br, bl] = shape.radii;
        const isRow = shape.kind === 'key' && shape.target === 'button';
        const joined = [Number(isRow && tl === 0 && bl === 0), Number(isRow && tr === 0 && br === 0)];
        slab.set({
            u_wall: wall, u_round: Math.max(0.6, Math.min(round, shape.width / 2, shape.height / 2)), u_soft: soft, u_shade: shade,
            u_clear: clear, u_spread: spread, u_side: rgb(side), u_dent: dent, u_line: line, u_lineWidth: lineWidth,
            u_joined: joined,
        });
        if (joined[0] || joined[1]) {
            // Its shade must not fall on the pats it was cut from.
            const at = (x) => Math.round((x - frame.view.x) * frame.dpr);
            const left = joined[0] ? at(shape.x) : 0;
            gl.enable(gl.SCISSOR_TEST);
            gl.scissor(left, 0, Math.max(0, (joined[1] ? at(shape.x + shape.width) : gl.drawingBufferWidth) - left), gl.drawingBufferHeight);
        }
        drawShape(slab, frame, shape, 10 + wall * 3);
        gl.disable(gl.SCISSOR_TEST);
    };
    return {
        draw(frame) {
            give.update(frame);
            const shapes = joinBands(frame.shapes);
            const { isDark } = frame;
            const accent = frame.token('--color-accent');
            const edge = frame.token('--skeu-sheet-side');
            /** By day the accent is enamel. At night it is butter. */
            const glazed = isDark ? 1 : 0;
            /** Plain butter, whose edges are the slabs' own yellow. */
            const isPat = ({ color: [r, g, b] }) => !isDark && r > 0.9 && g > 0.9 && b < 0.9;
            const accentSide = isDark ? deeper(accent, 1.7) : deeper(accent, 1.25);
            bindScreen();
            gl.disable(gl.BLEND);
            ground.set({ u_ground: rgb(frame.ground) });
            drawView(ground, frame);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            const drawGlaze = (shape, groove) => {
                const lying = inGroove(shape, groove);
                if (lying.width < 0.5)
                    return;
                const side = deeper(shape.color, isDark ? 1.7 : 1.25);
                drawSlab(frame, lying, { wall: 0.6, round: lying.height * 0.5, side, soft: glazed, clear: 0, shade: 0.7 });
            };
            let groove = null;
            for (const shape of shapes) {
                const { kind, target, on, height, el } = shape;
                if (target === 'slider-track')
                    groove = shape;
                if (kind === 'sheet') {
                    if (target === 'avatar')
                        drawSlab(frame, shape, { wall: 1.5, round: 5, side: mix(edge, deeper(shape.color), 0.4), shade: 0.8 });
                    else if (target === 'chip')
                        drawSlab(frame, shape, { wall: 1.2, round: 4, side: deeper(shape.color, 1.6), shade: 0.6 });
                    else {
                        const { at, dent, x, y } = give.of(shape);
                        const isPlain = el.matches('[data-variant="default"],dialog,[popover],.astryx-popover,.astryx-drawer,.astryx-selectable-card,.astryx-clickable-card') ||
                            target === 'dialog' || target === 'popover' || target === 'drawer';
                        const isLayer = target === 'dialog' || target === 'popover' || target === 'drawer' || target === 'toast';
                        const wall = isLayer ? 0 : target === 'chat-message-bubble' ? 2.6 : 4.6;
                        const isMessage = target === 'chat-message-bubble';
                        // A layer is cut to its corners by the page. Reach past them, so nothing shows there.
                        const radii = isLayer ? shape.radii.map(r => Math.max(0, r - 2)) : shape.radii;
                        drawSlab(frame, { ...shape, radii, hover: isCardKey(shape) ? shape.hover : 0 }, {
                            wall: Math.max(1, wall - at) * Number(!isLayer), round: isMessage ? 6 : isDark ? 5 : 6.5,
                            side: isPlain || isMessage ? edge : deeper(shape.color, 1.6), shade: Number(!isLayer), spread: isMessage ? 0 : isDark && isPlain ? 0.018 : 0.006,
                            // By day a toast is a glazed crock, not butter.
                            soft: target === 'toast' && !isDark ? 0 : 1, dent: [x, y, dent * 0.7], line: isCardKey(shape) ? [accent[0], accent[1], accent[2], on] : undefined, lineWidth: 3,
                        });
                    }
                }
                else if (kind === 'well') {
                    const isGroove = height < 30 && target !== 'segmented-control' && !isMark(shape);
                    const isBand = target === 'calendar-range';
                    const filled = target === 'switch' ? on : 0;
                    const well = frame.token('--skeu-well');
                    scoop.set({
                        u_deep: isBand ? 3 : isMark(shape) ? 4 : isGroove ? Math.min(6, height * 0.42) : 5,
                        u_side: rgb(isBand ? deeper(shape.color) : isDark ? mix(well, edge, 0.5) : edge), u_wet: isBand ? 1 : filled,
                    });
                    drawShape(scoop, frame, shape, 5);
                    if (target === 'step-bar') {
                        const full = stepFill(shape);
                        if (full > 0.01)
                            drawGlaze({ ...shape, color: accent, width: shape.width * full }, shape);
                    }
                    if (isMark(shape) && on > 0.01) {
                        const tile = inset(shape, 1 + 4 * (1 - on));
                        drawSlab(frame, { ...tile, color: accent, opacity: shape.opacity * Math.min(1, on * 2) }, {
                            wall: 0.8, round: 3.5, side: accentSide, soft: glazed, clear: 0, shade: 0.6,
                        });
                    }
                }
                else if (kind === 'fill') {
                    drawGlaze(shape, target === 'slider-fill' && groove ? groove : shape.parent ?? shape);
                }
            }
            for (const shape of shapes) {
                const { kind, target, on, el, isDisabled } = shape;
                if (kind === 'knob') {
                    const isSlider = target === 'slider-thumb';
                    const isPale = !isSlider && !(isDark && on > 0.5);
                    knob.set({
                        u_soft: isSlider ? glazed : 1, u_collar: isSlider && !isDark ? 1 : 0,
                        u_side: rgb(isPale ? mix(shape.color, edge, isDark ? 0.25 : 0.8) : deeper(shape.color, 1.4)),
                    });
                    drawShape(knob, frame, shape, 14);
                }
                else if (kind === 'key') {
                    const { at, dent, x, y } = give.of(shape);
                    if (target === 'button' || target === 'toggle-button') {
                        const isPrimary = el.dataset.variant === 'primary';
                        const isOutlined = el.dataset.variant === 'secondary' && target === 'button';
                        const isEnamel = isPrimary && !isDark;
                        drawSlab(frame, isDisabled ? { ...shape, hover: 0 } : shape, {
                            wall: Math.max(0.8, (isDisabled ? 2 : 3.4) - at * (2.6 / GIVE)), round: isEnamel ? 4.5 : 6.5,
                            side: isPrimary ? accentSide : isPat(shape) ? edge : deeper(shape.color, isDark ? 1.35 : 2.1),
                            soft: isEnamel ? 0 : 1, shade: isDisabled ? 0.5 : 1,
                            // Enamel is hard: it goes down whole, and takes no print.
                            dent: [x, y, isEnamel ? 0 : Math.max(dent, target === 'toggle-button' ? 0.55 * (el.getAttribute('aria-pressed') === 'true' ? 1 : 0) : 0)],
                            line: isOutlined ? accent : undefined,
                        });
                    }
                    else if (target === 'calendar-day') {
                        drawSlab(frame, shape, { wall: Math.max(0.6, 1.6 - at * 0.5), round: 5, side: accentSide, soft: glazed, clear: 0 });
                    }
                    else {
                        const isTile = target === 'segmented-control-item';
                        drawSlab(frame, shape, { wall: isTile ? 1.4 : 2.2, round: 4.5, side: isTile || target === 'kbd-key' ? edge : isPat(shape) ? edge : deeper(shape.color, 1.9), shade: 0.9 });
                    }
                }
            }
            return give.isMoving();
        },
        dispose: give.dispose,
    };
};

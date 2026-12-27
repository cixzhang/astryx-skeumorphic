import { createTabRows, statusOf, statusTint } from 'astryx-skeuomorphic/scene';
import { createSprings } from '../toybox/springs.js';
import { createProofs } from './proof.js';
import { createRise, isBoardKey, isOven, SQUASH } from './rise.js';
import { BASKET, BOARD, BUN, MOONCAKE, OVEN, ROLL, SLICE, STUCCO, TABS, TILT, WALL } from './shaders.js';
/** How high a bun stands. */
const BUN_TOP = 11;
/** Its foot shows this far below the button's own box, so the words sit mid-crust. */
const BUN_FOOT = 3.2;
const mix = (a, b, t) => {
    const k = Math.min(1, Math.max(0, t));
    return [0, 1, 2, 3].map(i => a[i] + (b[i] - a[i]) * k);
};
const rgb = (color) => color.slice(0, 3);
const isMark = ({ target }) => target === 'checkbox-indicator' || target === 'radio-indicator';
const inset = (shape, by) => ({
    ...shape,
    x: shape.x + by, y: shape.y + by, width: Math.max(0, shape.width - 2 * by), height: Math.max(0, shape.height - 2 * by),
    radii: shape.radii.map(r => Math.max(0, r - by)),
});
/** A roll lying in its trough, with a little of the trough showing round it. */
function inTrough(shape, trough) {
    const gap = Math.max(2, trough.height * 0.2);
    const left = Math.max(shape.x, trough.x + gap);
    const right = Math.min(shape.x + shape.width, trough.x + trough.width - gap);
    const height = trough.height - 2 * gap;
    const width = Math.max(0, right - left);
    const r = Math.min(height, width) / 2;
    return { ...shape, x: left, y: trough.y + gap, width, height, radii: [r, r, r, r] };
}
/** Core gives each chosen day a piece of the range. Pieces that touch are one trough. */
function joinRuns(shapes) {
    const runs = new Map();
    let run = null;
    for (const shape of shapes) {
        if (shape.target !== 'calendar-range')
            continue;
        if (run && Math.abs(run.y - shape.y) < 1 && Math.abs(run.x + run.width - shape.x) < 3) {
            run.width = shape.x + shape.width - run.x;
            run.radii = [run.radii[0], shape.radii[1], shape.radii[2], run.radii[3]];
        }
        else
            runs.set(shape, (run = { ...shape }));
    }
    return runs;
}
/** How much of a step's bar is full, from 0 to 1, while Core animates it. */
function stepFill({ el }) {
    const { transform } = getComputedStyle(el, '::before');
    return transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).a;
}
/** Which icing someone gets. The same name always gets the same one. */
const ICINGS = ['--skeu-icing-rose', '--skeu-icing-lemon', '--skeu-icing-mint', '--skeu-icing-apricot', '--skeu-icing-sea'];
const icingOf = (name) => ICINGS[[...name].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7) % ICINGS.length];
/** Bread on white counters in a clean, bright room, with the oven lit. */
export const bread = ({ gl, program, target: offscreen, bindScreen, drawView, drawShape }) => {
    const wall = program(WALL);
    const bun = program(BUN);
    const board = program(BOARD);
    const basket = program(BASKET);
    const roll = program(ROLL);
    const oven = program(OVEN);
    const slice = program(SLICE);
    const mooncake = program(MOONCAKE);
    const tabs = program(TABS);
    const rows = createTabRows();
    const rise = createRise();
    const proofs = createProofs();
    // Only for its pops: what jumps up when it is chosen.
    const { pop, isMoving: isPopping, update: settle } = createSprings();
    const plaster = program(STUCCO);
    const stucco = offscreen();
    const bakeStucco = (dpr) => {
        const size = dpr > 1.25 ? 1024 : 512;
        if (stucco.width === size)
            return;
        stucco.resize(size, size);
        for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
            gl.bindTexture(gl.TEXTURE_2D, stucco.textures[0]);
            gl.texParameteri(gl.TEXTURE_2D, wrap, gl.REPEAT);
        }
        stucco.bind();
        gl.disable(gl.BLEND);
        plaster.set({ u_size: [size, size], u_view: [0, 0, 1, 1], u_quad: [0, 0, 1, 1], u_center: [0, 0] });
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const drawBun = (frame, shape, look) => {
        const { top, round, base = top * TILT, swell = 0, wash = 0.4, flour = 0, slash = 0, shade = 1, dent = [0, 0, 0], crease = 0, dull = 0 } = look;
        bun.set({
            u_top: top, u_base: base, u_round: Math.min(round, Math.min(shape.width, shape.height) / 2 + swell),
            u_swell: swell, u_wash: wash, u_flour: flour, u_slash: slash, u_shade: shade, u_dent: dent, u_crease: crease, u_dull: Math.min(1, Math.max(crease, dull)),
        });
        drawShape(bun, frame, shape, 12 + top * 2.2);
    };
    /** A loading button: the same bun, before and in the oven. Done, it is the button again. */
    const drawDough = (frame, shape, { risen, baked }) => {
        const top = 4 + (BUN_TOP - 4) * risen + 1.2 * Math.sin(baked * Math.PI);
        const isGlazed = shape.el.dataset.variant === 'primary';
        drawBun(frame, {
            ...shape, isDisabled: false, radii: shape.radii.map(r => Math.max(5, r)),
            // A pale bun browns a little past its own colour, or no one would see it bake.
            color: mix(frame.token('--skeu-dough'), mix(shape.color, frame.token('--skeu-crust'), isGlazed ? 0 : 0.45), baked),
        }, {
            top, base: (BUN_FOOT * top) / BUN_TOP, round: 5 + 8 * risen, swell: 2.4 * (risen - 1) + 0.6 * Math.sin(baked * Math.PI),
            wash: (isGlazed ? 1 : 0.35) * baked, flour: 1 - baked * Number(isGlazed), dull: 1 - baked,
        });
    };
    const drawBoard = (frame, shape, look) => {
        const { top, round, side, base = top * TILT, grain = 0, band = [0, 0, 0, 0], wash = 0, shade = 1 } = look;
        board.set({
            u_top: top, u_base: base, u_round: Math.min(round, shape.width / 2, shape.height / 2), u_swell: 0,
            u_side: rgb(side), u_grain: grain, u_band: band, u_wash: wash, u_shade: shade,
        });
        drawShape(board, frame, shape, 12 + top * 2.2);
    };
    /** Raises the open tab of every row that stands directly on `card`, or on the page. */
    const drawTabs = (frame, card) => {
        for (const place of rows.on(frame, card)) {
            tabs.set({
                ...place, u_radius: 14, u_dark: frame.isDark, u_dpr: frame.dpr, u_hasCard: card !== null, u_scene: [frame.sceneWidth, frame.sceneHeight],
                u_paint: rgb(card?.color ?? frame.ground), u_crust: rgb(frame.token('--skeu-crust')),
            });
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
    };
    const drawSlice = (frame, shape, look) => {
        const { top, round, rind, crust, scorch = 0, brown = 0.34 } = look;
        slice.set({
            u_top: top, u_base: top * TILT, u_round: round, u_swell: 0, u_shade: 1,
            u_crust: rgb(crust), u_rind: rind, u_scorch: scorch, u_brown: brown,
        });
        drawShape(slice, frame, { ...shape, color: frame.token('--skeu-toast') }, 12 + top * 2.2);
    };
    const drawOven = (frame, shape, look) => {
        const { top, base, heat } = look;
        oven.set({
            u_top: top, u_base: base, u_round: Math.min(3, Math.max(1, top)), u_swell: 0, u_shade: shape.isDisabled ? 0.4 : 1,
            u_heat: heat, u_frame: look.frame, u_iron: rgb(frame.token('--skeu-iron')),
        });
        drawShape(oven, frame, shape, 26);
    };
    /** `full` runs from nothing to pressed home, and a little past it. */
    const drawMooncake = (frame, shape, full, { dimple, isRound }) => {
        const at = inset(shape, (shape.height / 2) * 0.45 * (1 - full));
        mooncake.set({
            u_round: isRound, u_flutes: isRound ? 12 : 16, u_dimple: dimple, u_side: 1.4,
            u_relief: Math.min(1, Math.max(0, full * 2 - 1)),
            u_pale: rgb(frame.token('--skeu-gold')), u_char: rgb(frame.token('--skeu-char')),
        });
        drawShape(mooncake, frame, { ...at, color: frame.token('--skeu-crust'), opacity: shape.opacity * Math.min(1, full * 2.5) }, 6);
    };
    return {
        draw(frame) {
            rise.update(frame);
            proofs.update(frame);
            // Clears the pops' own record of movement for this frame.
            settle({ ...frame, shapes: [] });
            const { shapes } = frame;
            const toasted = frame.token('--skeu-toasted');
            const flour = frame.token('--skeu-well');
            const paint = frame.token('--skeu-sheet-side');
            const dough = frame.token('--skeu-dough');
            const crust = frame.token('--skeu-crust');
            const biscuit = frame.token('--skeu-biscuit');
            bakeStucco(frame.dpr);
            bindScreen();
            gl.disable(gl.BLEND);
            wall.texture('u_stucco', stucco.textures[0], 0);
            const scene = [frame.sceneWidth, frame.sceneHeight];
            wall.set({ u_ground: rgb(frame.ground), u_scene: scene });
            board.set({ u_scene: scene });
            drawView(wall, frame);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            drawTabs(frame, null);
            const drawRoll = (shape, trough) => {
                const lying = inTrough({ ...shape, color: shape.target === 'progress-bar-fill' ? shape.color : crust }, trough);
                if (lying.width < 0.5)
                    return;
                roll.set({ u_pale: rgb(dough), u_length: trough.width, u_scored: shape.target === 'progress-bar-fill' });
                drawShape(roll, frame, lying, 8);
            };
            const runs = joinRuns(shapes);
            let trough = null;
            for (const shape of shapes) {
                const { kind, target, on, height } = shape;
                if (target === 'slider-track')
                    trough = shape;
                if (kind === 'sheet') {
                    if (target === 'avatar') {
                        const isRest = shape.el.matches('.astryx-avatar-group-overflow');
                        const icing = frame.token(isRest ? '--skeu-key' : icingOf(shape.el.getAttribute('aria-label') ?? ''));
                        // Icing stops short of the biscuit's edge.
                        drawBoard(frame, { ...shape, color: biscuit }, { top: 4, round: 3, side: biscuit });
                        const iced = inset(shape, 2.5);
                        drawBoard(frame, { ...iced, color: icing }, { top: 1.6, round: 2.4, side: icing, wash: 0.5, shade: 0.35 });
                    }
                    else if (target === 'calendar-range') {
                        const run = runs.get(shape);
                        if (!run)
                            continue;
                        basket.set({ u_wall: 2.5 });
                        drawShape(basket, frame, run, 4);
                    }
                    else if (target === 'toast') {
                        // What failed was left in the oven. The rest comes out as toast.
                        if (shape.el.dataset.type === 'error')
                            drawOven(frame, shape, { top: 5, base: 5 * TILT, frame: 5, heat: 0.15 });
                        else
                            drawSlice(frame, shape, { top: 5, round: 3, rind: 5, crust });
                    }
                    else if (target === 'field-status') {
                        // A slice too, its crust as far gone as the news is bad.
                        drawSlice(frame, shape, { top: 2.6, round: 2.4, rind: 2.6, brown: 0.09, crust: frame.token(`--skeu-crust-${statusOf(shape) ?? 'error'}`) });
                    }
                    else if (target === 'chip') {
                        drawBoard(frame, shape, { top: 2.2, round: 3, side: shape.color, wash: 0.5, shade: 0.7 });
                    }
                    else {
                        const down = rise.depth(shape);
                        const isKey = isBoardKey(shape);
                        const top = target === 'chat-message-bubble' ? 5 : target === 'banner' ? 5 : 6;
                        const chosen = pop(shape, Number(on > 0.5), frame, 0.7);
                        // A tinted counter is painted right round.
                        const isTinted = target === 'banner' || target === 'chat-message-bubble';
                        drawBoard(frame, isKey ? shape : { ...shape, hover: 0 }, {
                            top: top - down / TILT, base: top * TILT - down, round: Math.min(5, top - 1), grain: 1,
                            side: isTinted ? mix(shape.color, paint, 0.5) : paint,
                            band: [crust[0], crust[1], crust[2], Math.min(1, Math.max(0, chosen))],
                        });
                        drawTabs(frame, shape);
                    }
                }
                else if (kind === 'well') {
                    const isTrough = height < 30 && target !== 'segmented-control' && !isMark(shape);
                    basket.set({ u_wall: isMark(shape) ? 4.5 : isTrough ? height * 0.42 : 4 });
                    drawShape(basket, frame, { ...shape, color: target === 'switch' ? mix(flour, toasted, on) : isMark(shape) ? flour : statusTint(frame, shape, 0.08) }, 5);
                    if (target === 'step-bar') {
                        const full = stepFill(shape);
                        if (full > 0.01)
                            drawRoll({ ...shape, width: shape.width * full }, shape);
                    }
                }
                else if (kind === 'fill') {
                    drawRoll(shape, target === 'slider-fill' && trough ? trough : shape.parent ?? shape);
                }
            }
            for (const shape of shapes) {
                const { kind, target, on, press, isDisabled } = shape;
                if (isMark(shape)) {
                    const full = pop(shape, on > 0.5 ? 1 : 0, frame);
                    if (full > 0.02)
                        drawMooncake(frame, inset(shape, 0.5), full, { dimple: target === 'radio-indicator' ? 3.4 : 0, isRound: target === 'radio-indicator' });
                }
                else if (kind === 'knob') {
                    const isSlider = target === 'slider-thumb';
                    const squash = isSlider ? 2.5 * press : 0;
                    drawBun(frame, shape, {
                        top: (isSlider ? 8 : 5) - squash, base: isSlider ? 2.6 : 1.6, round: isSlider ? 10 : 7, swell: squash * 0.4,
                        wash: 0.8, slash: isSlider ? 1 : 0, crease: rise.crease(shape) * 0.6, dull: isSlider ? press : 0,
                    });
                }
                else if (kind === 'key') {
                    if (isOven(shape)) {
                        const down = rise.depth(shape);
                        const proof = proofs.of(shape);
                        // While it works the fire comes and goes.
                        const heat = proof ? 0.15 + 0.6 * proof.risen : isDisabled ? 0 : Math.min(1, shape.hover * 0.6 + press * 0.7);
                        drawOven(frame, proof ? { ...shape, isDisabled: false } : shape, { top: 6 - down / TILT, base: 6 * TILT - down, frame: 4, heat });
                    }
                    else if (target === 'button' || target === 'toggle-button') {
                        const down = rise.depth(shape);
                        const proof = proofs.of(shape);
                        if (proof) {
                            drawDough(frame, shape, proof);
                            continue;
                        }
                        const isGlazed = shape.el.dataset.variant === 'primary';
                        const browned = target === 'toggle-button' ? on : 0;
                        // What it loses in height it gains round the sides. Buns in a row were
                        // baked touching, and still have a soft corner each.
                        drawBun(frame, { ...shape, radii: shape.radii.map(r => Math.max(5, r)), color: mix(shape.color, crust, browned) }, {
                            top: BUN_TOP - down * 1.7, base: BUN_FOOT - down, round: 13 - down, swell: Math.max(-0.6, down * 0.55),
                            wash: isGlazed ? 1 : 0.35 + 0.5 * browned, flour: isGlazed || isDisabled ? 0 : 1 - browned,
                            shade: isDisabled ? 0.45 : 1, dent: [...rise.dent(shape), Math.max(0, down / SQUASH) * press],
                            crease: rise.crease(shape), dull: isDisabled ? 0 : Math.max(down / SQUASH, 0.75 * browned),
                        });
                    }
                    else if (target === 'segmented-control-item') {
                        // Drawn whole inside its place, side and all, so the gap round it is even.
                        const top = 4;
                        const side = top * TILT;
                        drawSlice(frame, { ...shape, y: shape.y - 0.5, height: shape.height - side + 0.5 }, { top, round: 2.5, rind: 2.6, crust, scorch: 1 });
                    }
                    else if (target === 'calendar-day') {
                        const at = inset({ ...shape, x: shape.x + (shape.width - shape.height) / 2, width: shape.height }, 0);
                        drawMooncake(frame, at, pop(shape, 1, frame), { isRound: true, dimple: 0 });
                    }
                    else
                        drawBoard(frame, shape, { top: 3.6, round: 3.2, side: mix(shape.color, paint, 0.6) });
                }
            }
            return rise.isMoving() || proofs.isMoving() || isPopping();
        },
        dispose() {
            rise.dispose();
            rows.dispose();
        },
    };
};

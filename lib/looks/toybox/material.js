import { BODY, MAT, RECESS, ROD, SOCKET, TILT } from './shaders.js';
import { createSprings, TRAVEL } from './springs.js';
/** Room between a key and the socket it goes down into. */
const GAP = 1.5;
/** What stays above the surface when a key is all the way down. */
const PROUD = 1;
const REST = PROUD + TRAVEL / TILT;
/** Caps are drawn this much high, so a label looks centred on cap and near wall together. */
const LIFT = 1;
const mix = (a, b, t) => {
    const k = Math.min(1, Math.max(0, t));
    return [0, 1, 2, 3].map(i => a[i] + (b[i] - a[i]) * k);
};
const inset = (shape, by) => ({
    ...shape,
    x: shape.x + by, y: shape.y + by, width: Math.max(0, shape.width - 2 * by), height: Math.max(0, shape.height - 2 * by),
    radii: shape.radii.map(r => Math.max(0, r - by)),
});
const isMark = ({ target }) => target === 'checkbox-indicator' || target === 'radio-indicator';
/** A bar lying in its channel, with a little of the channel showing round it. */
function inChannel(shape, channel) {
    const gap = Math.max(2, channel.height * 0.2);
    const [left, right] = [Math.max(shape.x, channel.x + gap), Math.min(shape.x + shape.width, channel.x + channel.width - gap)];
    const height = channel.height - 2 * gap;
    const width = Math.max(0, right - left);
    const r = Math.min(height, width) / 2;
    return { ...shape, x: left, y: channel.y + gap, width, height, radii: [r, r, r, r] };
}
/** How much of a step's bar is full, from 0 to 1, while Core animates it. */
function stepFill({ el }) {
    const { transform } = getComputedStyle(el, '::before');
    return transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).a;
}
/** Which counter someone gets. The same name always gets the same one. */
const COUNTERS = ['--color-background-yellow', '--color-background-teal', '--color-background-pink', '--color-background-blue', '--color-background-green'];
const counterOf = (name) => COUNTERS[[...name].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7) % COUNTERS.length];
/** Thick satin plastic in soft daylight, on a smooth mat. */
export const plastic = ({ gl, program, bindScreen, drawView, drawShape }) => {
    const mat = program(MAT);
    const body = program(BODY);
    const socket = program(SOCKET);
    const recess = program(RECESS);
    const rod = program(ROD);
    const springs = createSprings();
    const drawBody = (frame, shape, look) => {
        const { top, round, crown = 0.1, dish = 0, sunk = 0, shade = 1, gloss = 1, band } = look;
        const limit = Math.min(shape.width, shape.height) / 2;
        body.set({
            u_top: top, u_base: look.base ?? top * TILT, u_round: Math.min(round, limit), u_crown: crown, u_dish: dish,
            u_sunk: sunk, u_shade: shade, u_gloss: gloss, u_band: band ?? [0, 0, 0, 0],
        });
        drawShape(body, frame, shape, 12 + top * 2.2);
    };
    return {
        draw(frame) {
            springs.update(frame);
            const { shapes } = frame;
            const accent = frame.token('--color-accent');
            const empty = frame.token('--skeu-well');
            bindScreen();
            gl.disable(gl.BLEND);
            mat.set({ u_ground: frame.ground.slice(0, 3), u_scene: [frame.sceneWidth, frame.sceneHeight] });
            drawView(mat, frame);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            // First what lies flat or is cut in, then what stands up out of it, so
            // joined keys can share one socket.
            let channel = null;
            for (const shape of shapes) {
                const { kind, target, on, height } = shape;
                if (target === 'slider-track')
                    channel = shape;
                if (kind === 'sheet') {
                    if (target === 'avatar') {
                        const name = shape.el.getAttribute('aria-label') ?? '';
                        const isRest = shape.el.matches('.astryx-avatar-group-overflow');
                        drawBody(frame, { ...shape, color: frame.token(isRest ? '--skeu-key' : counterOf(name)) }, { top: 3.2, round: 3.4, crown: 0.06 });
                    }
                    else if (target === 'chip')
                        drawBody(frame, shape, { top: 2.4, round: 3, crown: 0.05, shade: 0.8, gloss: 0.8 });
                    else if (target === 'chat-message-bubble')
                        drawBody(frame, shape, { top: 5, round: 5, crown: 0.03 });
                    else {
                        const lies = height < 70 && target === 'banner' ? 6 : 9;
                        const down = springs.depth(shape);
                        // Chosen, its edge is the lead colour, moulded in.
                        const chosen = springs.pop(shape, Number(on > 0.5), frame, 0.7);
                        const isTarget = shape.el.matches('.astryx-selectable-card,.astryx-clickable-card');
                        drawBody(frame, isTarget ? shape : { ...shape, hover: 0 }, {
                            top: lies - down / TILT, base: lies * TILT - down, round: 8, crown: 0,
                            band: [accent[0], accent[1], accent[2], Math.min(1, Math.max(0, chosen))],
                        });
                    }
                }
                else if (kind === 'well') {
                    const color = target === 'switch' ? mix(empty, accent, on) : isMark(shape) ? empty : shape.color;
                    const isChannel = height < 30 && target !== 'segmented-control';
                    recess.set({ u_wall: isChannel ? height * 0.42 : 5, u_steep: isMark(shape) ? 0.6 : isChannel ? 1 : 0.62 });
                    drawShape(recess, frame, { ...shape, color }, 5);
                    if (target === 'step-bar') {
                        const full = stepFill(shape);
                        if (full > 0.01)
                            drawShape(rod, frame, inChannel({ ...shape, color: accent, width: shape.width * full }, shape), 8);
                    }
                }
                else if (kind === 'fill') {
                    const bar = inChannel(shape, target === 'slider-fill' && channel ? channel : shape.parent ?? shape);
                    if (bar.width > 0.5)
                        drawShape(rod, frame, bar, 8);
                }
                else if (target === 'button' || target === 'toggle-button') {
                    socket.set({ u_base: REST * TILT - LIFT - springs.depth(shape), u_sunk: GAP });
                    drawShape(socket, frame, shape, 12);
                }
            }
            for (const shape of shapes) {
                const { kind, target, on } = shape;
                if (isMark(shape)) {
                    // Ticking it sends a peg up through the hole.
                    const up = springs.pop(shape, on > 0.5 ? 1 : 0, frame);
                    if (up < 0.02)
                        continue;
                    const top = 3.2 * up;
                    const peg = inset(shape, 2 + 2.5 * Math.max(0, 1 - up));
                    drawBody(frame, { ...peg, color: accent, opacity: shape.opacity * Math.min(1, up * 2.5) }, { top, base: 1.3, round: 5, crown: 0.14, shade: 0.6 });
                }
                else if (kind === 'knob') {
                    const isSlider = target === 'slider-thumb';
                    const top = isSlider ? 6.5 - 2 * shape.press : 4;
                    drawBody(frame, shape, {
                        top, base: isSlider ? 2.2 : 1.4, round: isSlider ? 7 : 5.5, crown: 0.16, dish: isSlider ? 0.56 : 0, shade: 1.1,
                    });
                }
                else if (kind === 'key') {
                    if (target === 'button' || target === 'toggle-button') {
                        const down = springs.depth(shape);
                        const color = target === 'toggle-button' ? mix(shape.color, accent, on) : shape.color;
                        drawBody(frame, { ...shape, color, y: shape.y - LIFT }, {
                            top: REST - down / TILT, base: REST * TILT - down, round: 5.5, sunk: GAP, shade: shape.isDisabled ? 0.4 : 1,
                        });
                    }
                    else
                        drawBody(frame, shape, { top: target === 'kbd-key' ? 3.6 : 4, round: 3.6, crown: 0.07 });
                }
            }
            return springs.isMoving();
        },
        dispose: springs.dispose,
    };
};

import { SCUMBLE } from './shaders.js';
/** CSS pixels to one repeat of the ground. GROUND has the same number in it. */
const SIZE = 1024;
/** A repeatable stream of numbers from 0 to 1. */
const numbers = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/**
 * The wash on the canvas, brushed on once: broad dry strokes, all leaning the
 * same way, each in one of a few hues. It holds amounts of hue and not colours,
 * so both modes share it. Strokes over an edge are repeated opposite.
 */
export function brushGround({ gl, program, target }) {
    const scumble = program(SCUMBLE);
    const tile = target(2);
    tile.resize(SIZE, SIZE);
    tile.bind();
    gl.disable(gl.SCISSOR_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const next = numbers(41);
    const between = (from, to) => from + (to - from) * next();
    scumble.set({ u_view: [0, 0, SIZE, SIZE] });
    for (let i = 0; i < 330; i++) {
        const lean = -0.96 + between(-0.24, 0.24);
        const [length, width] = [between(110, 250), between(20, 46)];
        const [x, y] = [next() * SIZE, next() * SIZE];
        const reach = Math.hypot(length, width) / 2 + 6;
        scumble.set({
            u_stroke: [Math.cos(lean), Math.sin(lean), length, width],
            u_hue: [between(-1, 1), between(-1, 1), between(-1, 1)],
            u_seed: next() * 60,
        });
        for (const dx of [-SIZE, 0, SIZE]) {
            for (const dy of [-SIZE, 0, SIZE]) {
                const [cx, cy] = [x + dx, y + dy];
                if (cx + reach < 0 || cx - reach > SIZE || cy + reach < 0 || cy - reach > SIZE)
                    continue;
                scumble.set({ u_quad: [cx - reach, cy - reach, 2 * reach, 2 * reach], u_center: [cx, cy] });
                gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            }
        }
    }
    for (const texture of tile.textures) {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
            gl.texParameteri(gl.TEXTURE_2D, wrap, gl.REPEAT);
    }
    return tile.textures;
}

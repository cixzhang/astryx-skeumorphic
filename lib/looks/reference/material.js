import { SHAPE_UNIFORMS } from 'astryx-skeuomorphic/scene';
/**
 * Plain clay. It looks like no theme; it shows a new material how to use the
 * scene, and lets the checks prove the scene without depending on one.
 */
export const clay = ({ gl, program, bindScreen, drawView, drawShape }) => {
    const ground = program(/* glsl */ `
    uniform vec3 u_ground;
    in vec2 v_scene;
    out vec4 color;
    void main() {
      color = vec4(u_ground + (hash(floor(v_scene * 2.)) - .5) * .02, 1.);
    }`);
    const part = program(/* glsl */ `
    ${SHAPE_UNIFORMS}
    uniform float u_height; // above the surface, or below it when negative
    out vec4 color;
    void main() {
      float d = roundedBox(v_local, u_half, u_radii);
      vec2 n = roundedBoxNormal(v_local, u_half, u_radii);
      float inside = smoothstep(.5, -.5, d * u_dpr);
      float lift = u_height * (1. - .8 * u_press);
      // The rim turns toward the lamp at the top left, or away from it.
      float rim = smoothstep(-3., 0., d) * dot(n, normalize(vec2(-.5, -1.))) * sign(u_height);
      vec3 face = u_color.rgb + rim * .16 + u_hover * .03;
      float dropped = softShadow(roundedBox(v_local - vec2(0., lift), u_half, u_radii), abs(lift) * 2.) * .28;
      float shade = u_height > 0. ? dropped * (1. - inside) : 0.;
      if (u_height < 0.) face *= 1. - .25 * smoothstep(-6., 0., roundedBox(v_local - vec2(0., 2.), u_half, u_radii));
      float alpha = max(inside * u_color.a, shade) * u_opacity;
      color = vec4(face * inside * u_color.a * u_opacity, alpha);
    }`);
    const height = { sheet: 5, well: -2, fill: 1, key: 4, knob: 3 };
    return {
        draw(frame) {
            bindScreen();
            gl.disable(gl.BLEND);
            ground.set({ u_ground: frame.ground.slice(0, 3) });
            drawView(ground, frame);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            for (const shape of frame.shapes) {
                part.set({ u_height: height[shape.kind] });
                drawShape(part, frame, shape, 24);
            }
            return false;
        },
    };
};

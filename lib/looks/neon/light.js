/** CSS pixels to one texel of the finest light map. Light is soft, so it can be coarse. */
const TEXEL = 4;
/** Each level doubles the reach. Six spread a lamp's light over about 500 pixels. */
const LEVELS = 6;
const SAMPLE = /* glsl */ `
uniform sampler2D u_from;
uniform vec4 u_view;
in vec2 v_scene;
out vec4 color;
vec2 uvAt() { vec2 uv = (v_scene - u_view.xy) / u_view.zw; return vec2(uv.x, 1. - uv.y); }
`;
/**
 * What glows is drawn into a small buffer, then spread. Adding blurs that each
 * double in width with equal weight gives very nearly the inverse-square
 * falloff of a lamp just above a surface: a bright core and a long, thin tail.
 */
export function createLightMap({ gl, program, target, drawView }) {
    // Dual-filter blur (Bjørge, 2015): cheap, and smooth enough to light with.
    const shrink = program(/* glsl */ `${SAMPLE}
    void main() {
      vec2 uv = uvAt(), e = .5 / vec2(textureSize(u_from, 0));
      vec3 sum = texture(u_from, uv).rgb * 4.;
      sum += texture(u_from, uv + e * vec2(-2, -2)).rgb + texture(u_from, uv + e * vec2(2, -2)).rgb;
      sum += texture(u_from, uv + e * vec2(-2, 2)).rgb + texture(u_from, uv + e * vec2(2, 2)).rgb;
      color = vec4(sum / 8., 1.);
    }`);
    const spread = program(/* glsl */ `${SAMPLE}
    uniform sampler2D u_own;
    uniform float u_ownWeight, u_wideWeight;
    void main() {
      vec2 uv = uvAt(), e = 1. / vec2(textureSize(u_from, 0));
      vec3 sum = vec3(0);
      sum += texture(u_from, uv + e * vec2(-1, 0)).rgb + texture(u_from, uv + e * vec2(1, 0)).rgb;
      sum += texture(u_from, uv + e * vec2(0, -1)).rgb + texture(u_from, uv + e * vec2(0, 1)).rgb;
      sum += 2. * (texture(u_from, uv + e * vec2(-.5, -.5)).rgb + texture(u_from, uv + e * vec2(.5, -.5)).rgb);
      sum += 2. * (texture(u_from, uv + e * vec2(-.5, .5)).rgb + texture(u_from, uv + e * vec2(.5, .5)).rgb);
      color = vec4(sum / 12. * u_wideWeight + texture(u_own, uv).rgb * u_ownWeight, 1.);
    }`);
    /** Which way the light comes from, worked out once here and not at every pixel. */
    const lean = program(/* glsl */ `${SAMPLE}
    float at(vec2 offset) { return dot(texture(u_from, uvAt() + offset / u_view.zw).rgb, vec3(.5, .4, .1)); }
    void main() {
      const float e = 12.;
      // A texture's y runs up, and a scene's runs down.
      vec4 s = vec4(at(vec2(e, 0)), at(vec2(-e, 0)), at(vec2(0, -e)), at(vec2(0, e)));
      vec2 g = vec2(s.x - s.y, s.z - s.w) / (dot(s, vec4(.25)) + .002);
      color = vec4(g / max(1., length(g)), 0., 1.);
    }`);
    // Without float buffers a direction has no sign, so light falls straight down.
    const isSigned = gl.getExtension('EXT_color_buffer_float') != null;
    const down = Array.from({ length: LEVELS + 1 }, () => target());
    const up = Array.from({ length: LEVELS }, () => target());
    const direction = target();
    return {
        /** Start drawing what glows. */
        begin({ view }) {
            for (let i = 0; i <= LEVELS; i++) {
                const size = TEXEL * 2 ** i;
                down[i].resize(view.width / size, view.height / size);
                up[i]?.resize(view.width / size, view.height / size);
            }
            direction.resize(view.width / 8, view.height / 8);
            down[0].bind();
            gl.clearColor(0, 0, 0, 1);
            gl.clear(gl.COLOR_BUFFER_BIT);
        },
        /** Spread it over the room. */
        end(frame) {
            gl.disable(gl.BLEND);
            for (let i = 1; i <= LEVELS; i++) {
                down[i].bind();
                shrink.texture('u_from', down[i - 1].textures[0], 0);
                drawView(shrink, frame);
            }
            for (let i = LEVELS - 1; i >= 0; i--) {
                up[i].bind();
                spread.texture('u_from', (i === LEVELS - 1 ? down[LEVELS] : up[i + 1]).textures[0], 0);
                spread.texture('u_own', down[i].textures[0], 1);
                // The finest level is the lamp itself, which is drawn sharp elsewhere.
                spread.set({ u_ownWeight: i ? 1 : 0.35, u_wideWeight: 1 });
                drawView(spread, frame);
            }
            direction.bind();
            if (isSigned) {
                // The coarse light, so small detail does not make it jitter.
                lean.texture('u_from', up[2].textures[0], 0);
                drawView(lean, frame);
            }
            else {
                gl.clear(gl.COLOR_BUFFER_BIT);
            }
        },
        /** All the light reaching each point. */
        get near() { return up[0].textures[0]; },
        /** Which way it comes from, along the surface. */
        get toward() { return direction.textures[0]; },
    };
}

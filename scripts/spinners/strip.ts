import {createKit} from '../../scene/kit';
import {BUN, TILT} from '../../looks/bakery/shaders';
import {proofAt} from '../../looks/bakery/proof';
import {DISH} from '../../looks/pottery/shaders';

/** Each is drawn this much larger, then brought down. */
const FINE = 3;
type Rgb = number[];
const hex = (text: string): Rgb => [1, 3, 5].map(i => parseInt(text.slice(i, i + 2), 16) / 255);
const mix = (a: Rgb, b: Rgb, t: number) => a.map((v, i) => v + (b[i] - v) * t);

interface Job {name: string; frames: number; size: number; source?: string; quality?: number}

/** Two are drawn with the shaders the scene itself uses. */
function fromScene(gl: WebGL2RenderingContext, name: string, pixels: number) {
  const kit = createKit(gl);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  if (name.startsWith('pottery')) {
    const dish = kit.program(DISH);
    const isDark = name === 'potteryDark';
    return (at: number) => {
      dish.set({
        u_view: [0, 0, 36, 36], u_quad: [0, 0, 36, 36], u_center: [18, 17.4], u_half: [15.6, 15.6], u_radii: [16, 16, 16, 16],
        u_color: [...hex(isDark ? '#43474a' : '#f7f9f9'), 1], u_dpr: pixels / 36, u_dark: isDark, u_turn: at, u_id: 1, u_opacity: 1, u_light: [0, 0, 100], u_still: 0,
      });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
  }
  const bun = kit.program(BUN);
  return (at: number) => {
    // The baked one leaves, and the next is there as small dough.
    const isNext = at >= 0.95;
    const {risen, baked} = proofAt(isNext ? 0 : Math.min(at, 0.92));
    const opacity = isNext ? (at - 0.95) / 0.05 : at > 0.9 ? 1 - (at - 0.9) / 0.05 : 1;
    const half = 7.6 + 3.4 * risen + 0.4 * Math.sin(baked * Math.PI);
    const top = 4 + 5 * risen + 0.8 * Math.sin(baked * Math.PI);
    bun.set({
      u_top: top, u_base: (top * TILT) / 2, u_round: Math.min(top, 4 + 5 * risen), u_swell: 0, u_shade: 0.5, u_wash: baked, u_flour: 0, u_slash: baked,
      u_dent: [0, 0, 0], u_crease: 0, u_dull: 1 - baked, u_scene: [28, 28],
      u_view: [0, 0, 28, 28], u_quad: [0, 0, 28, 28], u_center: [14, 14], u_half: [half * 1.1, half * 0.92], u_radii: [half, half, half, half],
      u_color: [...mix(hex('#f6e6c6'), hex('#d6954a'), baked), 1], u_parentColor: [1, 1, 1, 1], u_press: 0, u_hover: 0, u_focus: 0, u_on: 0,
      u_opacity: opacity, u_disabled: 0, u_id: 5, u_time: 0, u_dpr: pixels / 28, u_dark: 0,
    });
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}

function fromSource(gl: WebGL2RenderingContext, source: string, pixels: number) {
  const program = gl.createProgram()!;
  const vertex = '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0,1);}';
  for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, source]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'shader');
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.uniform2f(gl.getUniformLocation(program, 'u_res'), pixels, pixels);
  const t = gl.getUniformLocation(program, 't');
  return (at: number) => {
    gl.uniform1f(t, at);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

/** Draws every frame of a spinner side by side. */
(window as any).strip = ({name, frames, size, source, quality = 0.8}: Job) => {
  const pixels = size * FINE;
  const canvas = Object.assign(document.createElement('canvas'), {width: pixels, height: pixels});
  const gl = canvas.getContext('webgl2', {preserveDrawingBuffer: true})!;
  gl.viewport(0, 0, pixels, pixels);
  const draw = source ? fromSource(gl, source, pixels) : fromScene(gl, name, pixels);
  const film = Object.assign(document.createElement('canvas'), {width: size * frames, height: size});
  const paper = film.getContext('2d')!;
  paper.imageSmoothingQuality = 'high';
  for (let i = 0; i < frames; i++) {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    draw(i / frames);
    paper.drawImage(canvas, i * size, 0, size, size);
  }
  // A glow or a shade ends softly inside its own frame.
  const fade = Object.assign(document.createElement('canvas'), {width: size, height: size});
  const soft = fade.getContext('2d')!;
  const round = soft.createRadialGradient(size / 2, size / 2, size * (source ? 0.458 : 0.43), size / 2, size / 2, size * 0.498);
  round.addColorStop(0, '#000');
  round.addColorStop(1, '#0000');
  soft.fillStyle = round;
  soft.fillRect(0, 0, size, size);
  if (!name.startsWith('holiday')) {
    paper.globalCompositeOperation = 'destination-in';
    paper.fillStyle = paper.createPattern(fade, 'repeat')!;
    paper.fillRect(0, 0, film.width, size);
  }
  return film.toDataURL('image/webp', quality);
};

/**
 * Wraps the GL context so a phone run says what went wrong on screen.
 * The scene kit already throws when a program fails to link, but on a
 * device that throw is invisible and the screen just stays blank —
 * which is exactly what the simulator did. This records shader compile
 * and link logs, GL errors after draws, missing extensions, and null
 * object creation, and hands each one to `report` as it happens.
 */

export interface GlDiagnostics {
  info: string;
  errors: string[];
  shaders: number;
  programs: number;
  frames: number;
  fps: number | null;
  drawMs: number | null;
}

export const emptyDiagnostics = (): GlDiagnostics => ({
  info: 'waiting for GL context',
  errors: [],
  shaders: 0,
  programs: 0,
  frames: 0,
  fps: null,
  drawMs: null,
});

const ERROR_NAMES: Record<number, string> = {
  0x0500: 'INVALID_ENUM',
  0x0501: 'INVALID_VALUE',
  0x0502: 'INVALID_OPERATION',
  0x0505: 'OUT_OF_MEMORY',
  0x0506: 'INVALID_FRAMEBUFFER_OPERATION',
  0x0507: 'CONTEXT_LOST',
};

export const glErrorName = (code: number) =>
  ERROR_NAMES[code] ?? `0x${code.toString(16)}`;

const clip = (text: unknown, max = 1200) => {
  const said = String(text ?? '').trim();
  return said.length > max ? `${said.slice(0, max)}…` : said;
};

/** Version strings and buffer size, for telling OpenGL ES from WebGL at a glance. */
export function glInfo(gl: any): string {
  const param = (name: number) => {
    try {
      return gl.getParameter(name);
    } catch {
      return null;
    }
  };
  const parts = [
    param(gl.VERSION),
    param(gl.SHADING_LANGUAGE_VERSION),
    param(gl.RENDERER),
    gl.drawingBufferWidth && gl.drawingBufferHeight
      ? `${gl.drawingBufferWidth}×${gl.drawingBufferHeight}`
      : null,
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'GL context created, no version strings';
}

/**
 * A proxy over `gl` that reports failures and otherwise behaves as `gl`.
 * `onEvent` counts compiled shaders and linked programs.
 */
export function wrapGl(
  gl: any,
  report: (message: string) => void,
  onEvent: (kind: 'shader' | 'program') => void = () => {},
): any {
  const sources = new WeakMap<object, {type: number; source: string}>();
  const typeName = (type: number) =>
    type === gl.VERTEX_SHADER ? 'vertex' : type === gl.FRAGMENT_SHADER ? 'fragment' : `type ${type}`;

  let draws = 0;
  const checkError = (where: string) => {
    // Each answer waits for the graphics thread, so draws are sampled:
    // the first twenty, then every 120th. Setup calls always check.
    if (where.startsWith('draw') && ++draws > 20 && draws % 120 !== 0) return;
    try {
      const code = gl.getError();
      if (code) report(`gl.getError after ${where}: ${glErrorName(code)}`);
    } catch {
      // A context that cannot answer getError has bigger problems, reported elsewhere.
    }
  };

  return new Proxy(gl, {
    get(target, prop) {
      const value = Reflect.get(target, prop, target);
      if (typeof value !== 'function') return value;
      return (...args: any[]) => {
        const result = Reflect.apply(value, target, args);
        switch (prop) {
          case 'createShader':
            if (!result) report(`createShader(${typeName(args[0])}) returned null`);
            else sources.set(result, {type: args[0], source: ''});
            break;
          case 'shaderSource': {
            const known = sources.get(args[0]);
            if (known) known.source = String(args[1] ?? '');
            break;
          }
          case 'compileShader': {
            onEvent('shader');
            const known = sources.get(args[0]);
            let ok: unknown = true;
            try {
              ok = gl.getShaderParameter(args[0], gl.COMPILE_STATUS);
            } catch {}
            if (!ok) {
              let log = '';
              try {
                log = gl.getShaderInfoLog(args[0]) ?? '';
              } catch {}
              const head = clip(known?.source.split('\n').slice(0, 6).join('\n'), 300);
              report(
                `${typeName(known?.type ?? 0)} shader failed to compile:\n${clip(log) || '(empty info log)'}` +
                  (head ? `\nsource starts:\n${head}` : ''),
              );
            }
            break;
          }
          case 'createProgram':
            if (!result) report('createProgram() returned null');
            break;
          case 'linkProgram': {
            onEvent('program');
            let ok: unknown = true;
            try {
              ok = gl.getProgramParameter(args[0], gl.LINK_STATUS);
            } catch {}
            if (!ok) {
              let log = '';
              try {
                log = gl.getProgramInfoLog(args[0]) ?? '';
              } catch {}
              report(`program failed to link:\n${clip(log) || '(empty info log)'}`);
            }
            break;
          }
          case 'getExtension':
            if (!result) report(`note: extension missing: ${args[0]}`);
            break;
          case 'createTexture':
          case 'createBuffer':
          case 'createFramebuffer':
          case 'createRenderbuffer':
          case 'createVertexArray':
            if (!result) report(`${String(prop)}() returned null`);
            break;
          case 'getError':
            if (result) report(`gl.getError: ${glErrorName(Number(result))}`);
            break;
          case 'drawArrays':
          case 'drawElements':
          case 'drawArraysInstanced':
          case 'drawElementsInstanced':
          case 'bindFramebuffer':
          case 'framebufferTexture2D':
          case 'renderbufferStorage':
          case 'texImage2D':
          case 'texStorage2D':
            checkError(String(prop));
            break;
        }
        return result;
      };
    },
  });
}

/** Rolling frames-per-second over the last second of frame timestamps. */
export function fpsOf(times: readonly number[]): number | null {
  if (times.length < 2) return null;
  const span = (times[times.length - 1] - times[0]) / 1000;
  return span > 0 ? Math.round(((times.length - 1) / span) * 10) / 10 : null;
}

import {expect, test} from '@jest/globals';
import {fpsOf, glErrorName, wrapGl} from '../src/diagnostics';

/** A GL context that fails the ways a phone might. */
function fakeGl() {
  let error = 0;
  return {
    VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, COMPILE_STATUS: 3, LINK_STATUS: 4,
    drawingBufferWidth: 100, drawingBufferHeight: 200,
    createShader: (type: number) => ({type}),
    shaderSource: () => {},
    compileShader: () => {},
    getShaderParameter: (shader: {type: number}) => shader.type === 1,
    getShaderInfoLog: () => 'ERROR: 0:3: syntax error',
    createProgram: () => ({}),
    linkProgram: () => {},
    getProgramParameter: () => false,
    getProgramInfoLog: () => 'varying mismatch',
    getExtension: () => null,
    drawArrays: () => { error = 0x0502; },
    getError: () => { const said = error; error = 0; return said; },
  };
}

test('shader, link, extension and draw errors are reported', () => {
  const said: string[] = [];
  const counts: string[] = [];
  const gl = wrapGl(fakeGl(), message => said.push(message), kind => counts.push(kind));
  const vertex = gl.createShader(gl.VERTEX_SHADER);
  gl.shaderSource(vertex, 'void main() {}');
  gl.compileShader(vertex);
  const fragment = gl.createShader(gl.FRAGMENT_SHADER);
  gl.shaderSource(fragment, '#version 300 es\nvoid main() { broken }');
  gl.compileShader(fragment);
  gl.linkProgram(gl.createProgram());
  gl.getExtension('EXT_color_buffer_float');
  gl.drawArrays(0, 0, 3);
  expect(said.join('\n')).toContain('fragment shader failed to compile');
  expect(said.join('\n')).toContain('ERROR: 0:3: syntax error');
  expect(said.join('\n')).toContain('program failed to link');
  expect(said.join('\n')).toContain('extension missing: EXT_color_buffer_float');
  expect(said.join('\n')).toContain('INVALID_OPERATION');
  expect(counts).toEqual(['shader', 'shader', 'program']);
});

test('fps is frames over the span, and error codes have names', () => {
  expect(fpsOf([])).toBeNull();
  expect(fpsOf([0, 16, 33, 50])).toBe(60);
  expect(glErrorName(0x0506)).toBe('INVALID_FRAMEBUFFER_OPERATION');
});

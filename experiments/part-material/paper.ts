import type {Kit, Frame, Shape} from 'astryx-skeuomorphic/scene';
import {KEY, SHEET} from '../../swizzles/cardstock/shaders.ts';
import type {PartInput, PartMaterial} from './contract.ts';

const MARGIN = 12;
const TRAVEL = 2;
/** Every part is lit as if it lay here, unless it says where it is. */
const PAGE = 1100;
const SPOT = {x: PAGE * 0.4, y: 420};

/** Cardstock's own card and button shaders, fed only by the contract. */
export const paperParts = (kit: Kit): PartMaterial => {
  const {gl, program, bindScreen, drawShape} = kit;
  const sheet = program(SHEET);
  const key = program(KEY);
  return {
    margin: MARGIN,
    draw({role, width, height, radius, fill, isDark, press, on, isDisabled, extra}: PartInput, dpr) {
      const {x, y, pageWidth} = extra?.place ?? {x: SPOT.x - width / 2, y: SPOT.y - height / 2, pageWidth: PAGE};
      const shape = {
        x, y, width, height, color: fill, press, on, isDisabled, focus: 0, opacity: 1, id: 1, parent: null,
        hover: extra?.hover ?? 0, radii: [...(extra?.corners ?? [radius, radius, radius, radius])],
      } as unknown as Shape;
      const frame = {
        view: {x: x - MARGIN, y: y - MARGIN, width: width + 2 * MARGIN, height: height + 2 * MARGIN},
        time: 0, dpr, isDark, ground: fill,
      } as unknown as Frame;
      bindScreen();
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (role === 'sheet') {
        // Coloured paper is veined. The fill says whether it is coloured.
        const [r, g, b] = fill;
        const chroma = Math.max(r, g, b) - Math.min(r, g, b);
        sheet.set({u_sceneWidth: pageWidth, u_veined: chroma > 0.03, u_seed: Math.round((r * 7 + g * 13 + b * 29) * 10)});
        drawShape(sheet, frame, shape, MARGIN);
      } else {
        key.set({u_sceneWidth: pageWidth, u_full: TRAVEL, u_height: isDisabled ? 0.2 : TRAVEL * (1 - press)});
        drawShape(key, frame, shape, MARGIN);
      }
    },
  };
};

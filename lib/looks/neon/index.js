import { BUSY_CSS, MESSAGE_PART } from 'astryx-skeuomorphic/scene';
import { TUBE } from './icons.js';
import { LIT_UP } from './letters.js';
import { controlRoom } from './material.js';
import { PANEL } from './pictures.js';
/** The theme gives a terminal's copy button a cap of its own, as on any other key. */
const COPY = ['.astryx-code-block-copy-button', 'button', 'key'];
/** Drawn as a console in a dark room. */
export const neon = { draw: controlRoom, icons: TUBE, pictures: PANEL, letters: LIT_UP, extraParts: [COPY, MESSAGE_PART], css: BUSY_CSS, givesLight: true };

import { BUSY_CSS } from 'astryx-skeuomorphic/scene';
import { TUBE } from './icons.js';
import { controlRoom } from './material.js';
/** The theme gives a terminal's copy button a cap of its own, as on any other key. */
const COPY = ['.astryx-code-block-copy-button', 'button', 'key'];
/** Drawn as a console in a dark room. */
export const neon = { draw: controlRoom, icons: TUBE, extraParts: [COPY], css: BUSY_CSS };

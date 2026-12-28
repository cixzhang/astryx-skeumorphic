import {BUSY_CSS, MESSAGE_PART, type Look} from 'astryx-skeuomorphic/scene';
import {TUBE} from './icons.js';
import {controlRoom} from './material.js';
import {PANEL} from './pictures.js';

/** The theme gives a terminal's copy button a cap of its own, as on any other key. */
const COPY = ['.astryx-code-block-copy-button', 'button', 'key'] as const;

/** Drawn as a console in a dark room. */
export const neon: Look = {draw: controlRoom, icons: TUBE, pictures: PANEL, extraParts: [COPY, MESSAGE_PART], css: BUSY_CSS, givesLight: true};

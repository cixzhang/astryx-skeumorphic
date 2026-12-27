import {BUSY_CSS, type Look} from 'astryx-skeuomorphic/scene';
import {TUBE} from './icons.js';
import {controlRoom} from './material.js';

/** Drawn as a console in a dark room. */
export const neon: Look = {draw: controlRoom, icons: TUBE, css: BUSY_CSS};

import { BUSY_CSS } from 'astryx-skeuomorphic/scene';
import { GILDED_ICON } from './icons.js';
import { FOIL_CSS } from './foil.js';
import { gifts } from './material.js';
/** Drawn as wrapped gifts, in snow or by lamplight. */
export const holiday = { draw: gifts, icons: GILDED_ICON, css: BUSY_CSS + FOIL_CSS, followsScroll: true };

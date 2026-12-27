import {BUSY_CSS, LONE_MESSAGE_PART, type Look} from 'astryx-skeuomorphic/scene';
import {GILDED_ICON} from './icons.js';
import {FOIL_CSS} from './foil.js';
import {gifts} from './material.js';

/** Drawn as wrapped gifts, in snow or by lamplight. */
export const holiday: Look = {draw: gifts, icons: GILDED_ICON, extraParts: [LONE_MESSAGE_PART], css: BUSY_CSS + FOIL_CSS, followsScroll: true};

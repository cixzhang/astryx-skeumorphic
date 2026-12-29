import {BUSY_CSS, MESSAGE_PART, type Look, type Part} from 'astryx-skeuomorphic/scene';
import {GILDED_ICON} from './icons.js';
import {GILDED} from './letters.js';
import {FOIL_CSS} from './foil.js';
import {gifts} from './material.js';
import {LACQUERED} from './pictures.js';

/** Badges and tokens are small gift tags. */
const EXTRA_PARTS: readonly Part[] = [MESSAGE_PART, ['.astryx-badge', 'chip', 'sheet'], ['.astryx-token', 'chip', 'sheet']];

/** Drawn as wrapped gifts, in snow or by lamplight. */
export const holiday: Look = {draw: gifts, icons: GILDED_ICON, pictures: LACQUERED, letters: GILDED, extraParts: EXTRA_PARTS, css: BUSY_CSS + FOIL_CSS, followsScroll: true};

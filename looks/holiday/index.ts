import {BUSY_CSS, type Look} from 'astryx-skeuomorphic/scene';
import {FOIL_CSS} from './foil.js';
import {gifts} from './material.js';

/** Drawn as wrapped gifts, in snow or by lamplight. */
export const holiday: Look = {draw: gifts, css: BUSY_CSS + FOIL_CSS, followsScroll: true};

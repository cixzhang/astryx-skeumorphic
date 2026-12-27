import {BUSY_CSS, type Look, type Part} from 'astryx-skeuomorphic/scene';
import {cumulus} from './material.js';

/** What people say is a small cloud, and steps are gaps that fill. */
const EXTRA_PARTS: readonly Part[] = [
  ['.astryx-chat-message-bubble[data-variant="filled"]', 'chat-message-bubble', 'key'],
];

/** The cloud's edge is drawn inside what opens above the page, so its box throws no sharp shadow. */
const LAYER_CSS = '[data-skeu-scene="layer"]:not([data-skeu-region]) { box-shadow: 0 14px 30px -4px var(--skeu-cast), 0 3px 10px -2px var(--skeu-cast) !important; }';

/** Drawn as cloud that parts where it is touched. */
export const clouds: Look = {draw: cumulus, extraParts: EXTRA_PARTS, css: BUSY_CSS + LAYER_CSS, followsTouch: true, hasLooseEdges: true};

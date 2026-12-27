import {BUSY_CSS, type Look, type Part} from 'astryx-skeuomorphic/scene';
import {cumulus} from './material.js';

/** What people say is a small cloud, and steps are gaps that fill. */
const EXTRA_PARTS: readonly Part[] = [
  ['.astryx-chat-message-bubble[data-variant="filled"]', 'chat-message-bubble', 'key'],
];

/** The cloud's edge is drawn inside what opens above the page, so its box throws no sharp shadow. */
const LAYER_CSS = '[data-skeu-scene="layer"]:not([data-skeu-region]) { box-shadow: 0 18px 24px -18px var(--skeu-cast) !important; }';

/** A sheet from below runs off the sides and the bottom, so only its top is cloud's edge. Its body would hide that. */
const SHEET_CSS = `
.astryx-bottom-sheet { border-radius: 0 !important; border-width: 0 !important; padding-top: 14px !important; }
.astryx-bottom-sheet[data-skeu-scene="layer"] { box-shadow: none !important; }
.astryx-bottom-sheet > .astryx-bottom-sheet-handle { top: 14px; background: none; }
.astryx-bottom-sheet[data-skeu-scene="layer"] > div:not(.astryx-bottom-sheet-handle),
.astryx-bottom-sheet[data-skeu-scene="layer"] > div > div > div > div:is(:first-child, :last-child) { background-color: transparent; }
`;

/** Drawn as cloud that parts where it is touched. */
export const clouds: Look = {draw: cumulus, extraParts: EXTRA_PARTS, css: BUSY_CSS + LAYER_CSS + SHEET_CSS, followsTouch: true, hasLooseEdges: true};

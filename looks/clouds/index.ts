import {BUSY_CSS, MESSAGE_PART, type Look, type Part} from 'astryx-skeuomorphic/scene';
import {VAPOUR} from './icons.js';
import {VEILED} from './letters.js';
import {cumulus} from './material.js';
import {DYED} from './pictures.js';

/** What people say is a small cloud, and steps are gaps that fill. */
const EXTRA_PARTS: readonly Part[] = [
  MESSAGE_PART,
  ['.astryx-chat-message-bubble[data-variant="filled"]', 'chat-message-bubble', 'key'],
  ['.astryx-badge', 'chip', 'key'],
  ['.astryx-token', 'chip', 'key'],
  ['.astryx-avatar', 'avatar', 'key'],
  ['.astryx-avatar-group-overflow', 'avatar', 'key'],
  ['.astryx-calendar-range', 'calendar-range', 'well'],
  ['.astryx-calendar-day[data-selected]', 'calendar-day', 'key'],
  ['.astryx-stepper[data-orientation="horizontal"] .astryx-step-bar', 'step-bar', 'well'],
  ['.astryx-step-indicator[data-progress="completed"]:not([data-status])', 'step-indicator', 'key'],
  ['.astryx-step-indicator:not([data-status])', 'step-indicator', 'well'],
  ['.astryx-tab-indicator', 'tab-indicator', 'key'],
];

/** The scene draws how full a step is, and the disc or ring round its mark. */
const STEP_CSS = `
.astryx-step-bar[data-_skeu-lit]::before { visibility: hidden !important; }
.astryx-step-indicator[data-_skeu-lit] svg > circle:first-child { visibility: hidden; }
.astryx-step-indicator[data-_skeu-lit] { mask-image: none !important; border-radius: 50% !important; }
.astryx-step-indicator[data-_skeu-lit="key"] svg > path { stroke: var(--color-on-accent) !important; }
`;

/** The cloud's edge is drawn inside what opens above the page, so its box throws no sharp shadow. */
const LAYER_CSS = `
[data-_skeu-scene="layer"]:not([data-_skeu-region]) { box-shadow: 0 18px 24px -18px var(--skeu-cast) !important; }
.astryx-card[data-_skeu-scene="layer"], .astryx-banner[data-_skeu-scene="layer"] { box-shadow: none !important; }
`;

/** A sheet from below runs off the sides and the bottom, so only its top is cloud's edge. Its body would hide that. */
const SHEET_CSS = `
.astryx-bottom-sheet { border-radius: 0 !important; border-width: 0 !important; padding-top: 14px !important; }
.astryx-bottom-sheet[data-_skeu-scene="layer"] { box-shadow: none !important; }
.astryx-bottom-sheet > .astryx-bottom-sheet-handle { top: 14px; background: none; }
`;

/** Drawn as cloud that parts where it is touched. */
export const clouds: Look = {draw: cumulus, icons: VAPOUR, pictures: DYED, letters: VEILED, extraParts: EXTRA_PARTS, css: BUSY_CSS + STEP_CSS + LAYER_CSS + SHEET_CSS, followsTouch: true, givesLight: true, hasLooseEdges: true};

import {BUSY_CSS, MESSAGE_PART, type Look, type Part} from 'astryx-skeuomorphic/scene';
import {COBALT} from './icons.js';
import {BRUSHED} from './letters.js';
import {linglong} from './material.js';
import {GLAZED} from './pictures.js';

/**
 * Messages are slips of porcelain, written in a hollow, and steps are lit.
 * What a field has to say is written on one stroke of glaze.
 * The line under a row of tabs is a painted fret. A calendar is a palette, with
 * a dimple for each day and a groove from the first chosen one to the last.
 */
const EXTRA_PARTS: readonly Part[] = [
  MESSAGE_PART,
  ['.astryx-chat-message-bubble[data-variant="filled"]', 'chat-message-bubble', 'sheet'],
  ['.astryx-badge', 'chip', 'sheet'],
  ['.astryx-token', 'chip', 'sheet'],
  ['.astryx-stepper[data-orientation="horizontal"] .astryx-step-bar', 'step-bar', 'well'],
  ['.astryx-calendar-range', 'calendar-range', 'well'],
  ['.astryx-calendar-day[data-selected]', 'calendar-day', 'key'],
  // Today is ringed by the theme, and a day in a range lies in its groove.
  ['.astryx-calendar-day:not([data-in-range],[data-marker],[data-disabled])', 'calendar-day', 'well'],
  ['.astryx-tab-list', 'tab-list', 'sheet'],
  ['.astryx-tab-indicator', 'tab-indicator', 'key'],
];

/** The scene draws how full a step is; it reads that from this hidden box. */
const STEP_CSS = '.astryx-step-bar[data-_skeu-lit]::before { visibility: hidden !important; }';
/** With forced colours the painted fret is a plain line. */
const FORCED_CSS =
  '@media (forced-colors: active) { .astryx-tab-indicator { background-image: none !important; height: 3px !important; } ' +
  '.astryx-tab-indicator[data-selected] { background: Highlight !important; } }';

/** Drawn as pierced porcelain on a plain table. */
export const pottery: Look = {draw: linglong, icons: COBALT, pictures: GLAZED, letters: BRUSHED, extraParts: EXTRA_PARTS, css: BUSY_CSS + STEP_CSS + FORCED_CSS, followsScroll: true, givesLight: true};

import {TABS_CSS, type Look, type Part} from 'astryx-skeuomorphic/scene';
import {BURNT} from './icons.js';
import {SCORCHED} from './letters.js';
import {bread} from './material.js';
import {ICED} from './pictures.js';

/** Iced biscuits for people, mooncakes for chosen days, counters for messages. */
const EXTRA_PARTS: readonly Part[] = [
  ['.astryx-avatar', 'avatar', 'sheet'],
  ['.astryx-avatar-group-overflow', 'avatar', 'sheet'],
  ['.astryx-calendar-range', 'calendar-range', 'sheet'],
  ['.astryx-calendar-day[data-selected]', 'calendar-day', 'key'],
  ['.astryx-badge', 'chip', 'sheet'],
  ['.astryx-token', 'chip', 'sheet'],
  ['.astryx-chat-message-bubble[data-variant="filled"]', 'chat-message-bubble', 'sheet'],
  ['.astryx-stepper[data-orientation="horizontal"] .astryx-step-bar', 'step-bar', 'well'],
];

const CSS = `
/* The scene moves what it draws; the theme's own travel stands in only where
   there is no scene. */
[data-_skeu-lit='key'], [data-_skeu-lit='sheet'] { transform: none !important; }
/* Read by the scene, drawn by it, and so not shown. */
.astryx-step-bar[data-_skeu-lit]::before { visibility: hidden !important; }
[data-_skeu-lit] .astryx-avatar-fallback { background: none !important; }
`;

/** Drawn as a bakery's wall and counters. */
export const bakery: Look = {draw: bread, icons: BURNT, pictures: ICED, letters: SCORCHED, extraParts: EXTRA_PARTS, css: CSS + TABS_CSS};

import type {Look, Part} from 'astryx-skeuomorphic/scene';
import {butter as draw} from './material.js';

/** Labels are small pats, messages are slabs, and chosen days are drawn too. */
const EXTRA_PARTS: readonly Part[] = [
  ['.astryx-avatar', 'avatar', 'sheet'],
  ['.astryx-avatar-group-overflow', 'avatar', 'sheet'],
  ['.astryx-badge', 'chip', 'sheet'],
  ['.astryx-token', 'chip', 'sheet'],
  ['.astryx-chat-message-bubble[data-variant="filled"]', 'chat-message-bubble', 'sheet'],
  ['.astryx-chat-composer > [data-astryx-field-frame]', 'chat-composer', 'well'],
  ['.astryx-stepper[data-orientation="horizontal"] .astryx-step-bar', 'step-bar', 'well'],
  ['.astryx-calendar-range', 'calendar-range', 'well'],
  ['.astryx-calendar-day[data-selected]', 'calendar-day', 'key'],
];

const CSS = `
/* The scene moves what it draws; the theme's own travel stands in only where
   there is no scene. */
[data-skeu-lit='key'], [data-skeu-lit='sheet'] { transform: none !important; }
/* Read by the scene, drawn by it, and so not shown. */
.astryx-step-bar[data-skeu-lit]::before { visibility: hidden !important; }
[data-skeu-lit] .astryx-avatar-fallback { background: none !important; }
`;

/** Drawn in butter, waxed paper and enamel. */
export const butter: Look = {draw, extraParts: EXTRA_PARTS, css: CSS};

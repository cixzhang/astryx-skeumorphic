import {BUSY_CSS, MESSAGE_PART, type Look, type Part} from 'astryx-skeuomorphic/scene';
import {PRESSED} from './icons.js';
import {MELTED} from './letters.js';
import {butter as draw} from './material.js';
import {MARGARINE} from './pictures.js';

/** Labels are small pats, messages are slabs, and chosen days are drawn too. */
const EXTRA_PARTS: readonly Part[] = [
  MESSAGE_PART,
  ['.astryx-avatar', 'avatar', 'sheet'],
  ['.astryx-avatar-group-overflow', 'avatar', 'sheet'],
  ['.astryx-badge', 'chip', 'sheet'],
  ['.astryx-token', 'chip', 'sheet'],
  ['.astryx-chat-message-bubble[data-variant="filled"]', 'chat-message-bubble', 'sheet'],
  ['.astryx-stepper[data-orientation="horizontal"] .astryx-step-bar', 'step-bar', 'well'],
  ['.astryx-calendar-range', 'calendar-range', 'well'],
  ['.astryx-calendar-day[data-selected]', 'calendar-day', 'key'],
];

const HERE = '[data-astryx-theme="butter-material"]';
const KNIFE = '.astryx-slider-thumb[data-_skeu-lit]:not([data-orientation="vertical"])';

const CSS = `
/* The scene moves what it draws; the theme's own travel stands in only where
   there is no scene. */
[data-_skeu-lit='key'], [data-_skeu-lit='sheet'] { transform: none !important; }
/* Read by the scene, drawn by it, and so not shown. */
.astryx-step-bar[data-_skeu-lit]::before { visibility: hidden !important; }
/* In the dark a slider's handle is a knife, taller than it is wide. Its focus
   ring follows it, and the value stands clear of the blade. */
${HERE}, [data-astryx-media="light"] { --skeu-knife: 0; }
${HERE}[data-theme="dark"], [data-astryx-media="dark"] { --skeu-knife: 1; }
@media (prefers-color-scheme: dark) {
  ${HERE}:not([data-theme]) { --skeu-knife: 1; }
}
${KNIFE}:focus-visible { outline-width: calc(2px * (1 - var(--skeu-knife))) !important; }
${KNIFE}:focus-visible::after {
  content: "";
  position: absolute;
  inset: -11px 4px;
  border-radius: 7px;
  outline: calc(2px * var(--skeu-knife)) solid var(--color-accent);
  outline-offset: 3px;
}
.astryx-slider-control:has(${KNIFE}) .astryx-tooltip { margin-block-end: calc(4px + 16px * var(--skeu-knife)); }
[data-_skeu-lit] .astryx-avatar-fallback { background: none !important; }
`;

/** Drawn in butter, waxed paper and enamel. */
export const butter: Look = {draw, icons: PRESSED, pictures: MARGARINE, letters: MELTED, extraParts: EXTRA_PARTS, css: BUSY_CSS + CSS};

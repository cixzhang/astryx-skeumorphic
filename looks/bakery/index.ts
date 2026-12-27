import {TABS_CSS, type Look, type Part} from 'astryx-skeuomorphic/scene';
import {bread} from './material.js';

/** Iced biscuits for people, mooncakes for chosen days, counters for messages. */
const EXTRA_PARTS: readonly Part[] = [
  ['.astryx-avatar', 'avatar', 'sheet'],
  ['.astryx-avatar-group-overflow', 'avatar', 'sheet'],
  ['.astryx-calendar-range', 'calendar-range', 'sheet'],
  ['.astryx-calendar-day[data-selected]', 'calendar-day', 'key'],
  ['.astryx-badge', 'chip', 'sheet'],
  ['.astryx-token', 'chip', 'sheet'],
  ['.astryx-chat-message-bubble[data-variant="filled"]', 'chat-message-bubble', 'sheet'],
  ['.astryx-chat-composer > [data-astryx-field-frame]', 'chat-composer', 'well'],
  ['.astryx-stepper[data-orientation="horizontal"] .astryx-step-bar', 'step-bar', 'well'],
];

const CSS = `
/* The scene moves what it draws; the theme's own travel stands in only where
   there is no scene. */
[data-skeu-lit='key'], [data-skeu-lit='sheet'] { transform: none !important; }
/* Read by the scene, drawn by it, and so not shown. */
.astryx-step-bar[data-skeu-lit]::before { visibility: hidden !important; }
[data-skeu-lit] .astryx-avatar-fallback { background: none !important; }
`;

/**
 * While something loads, a bun rises and browns, and then the next. It stands in
 * for the ring, which keeps its place and its name. On a button the ring stays.
 */
const PROVING_CSS = `
.astryx-spinner:not([data-shade="inherit"], [data-shade="onMedia"]) { position: relative; }
.astryx-spinner:not([data-shade="inherit"], [data-shade="onMedia"]) > * { visibility: hidden; }
.astryx-spinner:not([data-shade="inherit"], [data-shade="onMedia"])::before {
  content: "";
  position: absolute;
  inset: 14% 2% 6%;
  border-radius: 50% 50% 42% 42% / 66% 66% 34% 34%;
  transform-origin: 50% 100%;
  background-color: var(--skeu-crust);
  background-image:
    radial-gradient(38% 26% at 36% 24%, #fff8e6b3, transparent),
    linear-gradient(transparent 52%, color-mix(in srgb, var(--skeu-dough) 85%, transparent) 96%);
  box-shadow: inset 0 -1px 1px #5a2c0a40, 0 1px 2px var(--skeu-cast);
  animation: skeu-prove 2.6s cubic-bezier(0.35, 0, 0.3, 1) infinite;
}
@keyframes skeu-prove {
  0% { transform: scale(0.62, 0.4); background-color: var(--skeu-dough); opacity: 0; }
  12% { transform: scale(0.66, 0.44); background-color: var(--skeu-dough); opacity: 1; }
  58% { transform: scale(1.03, 1); background-color: var(--skeu-dough); }
  66% { transform: scale(0.99, 0.97); }
  86% { transform: scale(1); background-color: var(--skeu-crust); opacity: 1; }
  100% { transform: scale(1); background-color: var(--skeu-crust); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .astryx-spinner::before { animation-name: skeu-brown !important; }
}
@keyframes skeu-brown { 0%, 100% { background-color: var(--skeu-dough); } 50% { background-color: var(--skeu-crust); } }
@media (forced-colors: active) {
  .astryx-spinner > * { visibility: visible !important; }
  .astryx-spinner::before { display: none !important; }
}
`;

/** Drawn as a bakery's wall and counters. */
export const bakery: Look = {draw: bread, extraParts: EXTRA_PARTS, css: CSS + TABS_CSS + PROVING_CSS};

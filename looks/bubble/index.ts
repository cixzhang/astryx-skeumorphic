import {BUSY_CSS, type Look, type Part} from 'astryx-skeuomorphic/scene';
import {BEAD} from './icons.js';
import {LETTERS_CSS} from './letters.js';
import {soapFilm} from './material.js';
import {BLOWN} from './pictures.js';

/** Messages are bubbles, written in a dimple, labels are small ones, and steps fill up with liquid. */
const EXTRA_PARTS: readonly Part[] = [
  ['.astryx-chat-message-bubble[data-variant="filled"]', 'chat-message-bubble', 'key'],
  ['.astryx-badge', 'chip', 'key'],
  ['.astryx-token', 'chip', 'key'],
  ['.astryx-avatar', 'avatar', 'key'],
  ['.astryx-avatar-group-overflow', 'avatar', 'key'],
  // A loading button simmers instead, and its spinner is hidden.
  ['.skeu-spin-bubble:not(.astryx-button *)', 'spinner', 'key'],
  ['.astryx-stepper[data-orientation="horizontal"] .astryx-step-bar', 'step-bar', 'well'],
];

/** The scene draws how full a step is; it reads that from this hidden box. */
const STEP_CSS = '.astryx-step-bar[data-_skeu-lit]::before { visibility: hidden !important; }';
/** The colour behind initials would hide the bubble. A photograph does hide it, so it has the glass laid over it. */
const AVATAR_CSS = `
[data-_skeu-lit] .astryx-avatar-fallback { background: none !important; }
.astryx-avatar[data-_skeu-lit]:has(img)::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  background:
    radial-gradient(ellipse 17% 11% at 31% 19%, rgb(255 255 255 / 0.85), transparent),
    radial-gradient(ellipse 12% 7% at 69% 83%, rgb(255 255 255 / 0.5), transparent),
    radial-gradient(closest-side, transparent 68%, rgb(255 255 255 / 0.4) 97%),
    conic-gradient(from 200deg, #ffd98a, #ff9fd0, #a99bff, #7fe0ff, #a6f2b4, #ffd98a);
  background-blend-mode: normal, normal, soft-light, normal;
  mask: radial-gradient(closest-side, transparent 78%, rgb(0 0 0 / 0.75) 98%), radial-gradient(ellipse 20% 14% at 31% 19%, #000, transparent), radial-gradient(ellipse 14% 9% at 69% 83%, #000, transparent);
}
`;
/** A day you choose starts squashed and springs back. Themes cannot hold keyframes. */
const BLOW_CSS = '@keyframes skeu-blow { from { scale: var(--skeu-squash-small, 1 1); } }';

/**
 * A tooltip is blown up, wobbles once, and pops: it swells as it goes. Core hides
 * it at once, so it has to be held on the page for that long.
 */
const TOOLTIP_CSS = `
@media (prefers-reduced-motion: no-preference) {
  .astryx-tooltip {
    transition: scale 130ms cubic-bezier(0.2, 0.8, 0.4, 1), opacity 130ms ease-in, display 130ms allow-discrete, overlay 130ms allow-discrete !important;
  }
  .astryx-tooltip:not(:popover-open) { scale: 1.16; opacity: 0 !important; }
  .astryx-tooltip:popover-open { animation: skeu-inflate 420ms cubic-bezier(0.3, 0, 0.4, 1) !important; }
}
@keyframes skeu-inflate {
  0% { scale: 0.3; opacity: 0; }
  45% { scale: 1.07 0.93; opacity: 1; }
  70% { scale: 0.97 1.04; }
  100% { scale: 1; }
}
`;

/** Drawn as bubbles on still water. */
export const bubble: Look = {draw: soapFilm, icons: BEAD, pictures: BLOWN, extraParts: EXTRA_PARTS, css: BUSY_CSS + STEP_CSS + AVATAR_CSS + BLOW_CSS + LETTERS_CSS + TOOLTIP_CSS};

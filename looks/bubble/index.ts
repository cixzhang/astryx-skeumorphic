import type {Look, Part} from 'astryx-skeuomorphic/scene';
import {LETTERS_CSS} from './letters.js';
import {soapFilm} from './material.js';

/** Messages are bubbles, written in a dimple, labels are small ones, and steps fill up with liquid. */
const EXTRA_PARTS: readonly Part[] = [
  ['.astryx-chat-message-bubble[data-variant="filled"]', 'chat-message-bubble', 'key'],
  ['.astryx-badge', 'chip', 'key'],
  ['.astryx-token', 'chip', 'key'],
  ['.astryx-chat-composer > [data-astryx-field-frame]', 'chat-composer', 'well'],
  ['.astryx-stepper[data-orientation="horizontal"] .astryx-step-bar', 'step-bar', 'well'],
];

/** The scene draws how full a step is; it reads that from this hidden box. */
const STEP_CSS = '.astryx-step-bar[data-skeu-lit]::before { visibility: hidden !important; }';
/** A day you choose starts squashed and springs back. Themes cannot hold keyframes. */
const BLOW_CSS = '@keyframes skeu-blow { from { scale: var(--skeu-squash-small, 1 1); } }';

/** Drawn as bubbles on still water. */
export const bubble: Look = {draw: soapFilm, extraParts: EXTRA_PARTS, css: STEP_CSS + BLOW_CSS + LETTERS_CSS};

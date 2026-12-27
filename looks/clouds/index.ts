import {BUSY_CSS, type Look, type Part} from 'astryx-skeuomorphic/scene';
import {cumulus} from './material.js';

/** What people say is a small cloud, and steps are gaps that fill. */
const EXTRA_PARTS: readonly Part[] = [
  ['.astryx-chat-message-bubble[data-variant="filled"]', 'chat-message-bubble', 'key'],
];

/** Drawn as cloud that parts where it is touched. */
export const clouds: Look = {draw: cumulus, extraParts: EXTRA_PARTS, css: BUSY_CSS};

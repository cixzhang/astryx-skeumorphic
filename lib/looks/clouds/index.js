import { BUSY_CSS } from 'astryx-skeuomorphic/scene';
import { cumulus } from './material.js';
/** What people say is a small cloud, and steps are gaps that fill. */
const EXTRA_PARTS = [
    ['.astryx-chat-message-bubble[data-variant="filled"]', 'chat-message-bubble', 'key'],
];
/** Drawn as cloud that parts where it is touched. */
export const clouds = { draw: cumulus, extraParts: EXTRA_PARTS, css: BUSY_CSS };

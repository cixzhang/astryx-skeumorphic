import type {Look} from 'astryx-skeuomorphic/scene';
import {oil} from './material.js';
import {EXTRA_PARTS, SCENE_CSS} from './parts.js';

/** Painted in oil on canvas. */
export const impasto: Look = {draw: oil, extraParts: EXTRA_PARTS, css: SCENE_CSS};

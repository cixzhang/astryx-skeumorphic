import {BUSY_CSS, MESSAGE_PART, TABS_CSS, type Look} from 'astryx-skeuomorphic/scene';
import {STAMPED} from './icons.js';
import {EMBOSSED} from './letters.js';
import {paper} from './material.js';
import {PAPER_PIECE} from './pictures.js';
import {PRESS, STATIONERY_CSS} from './stationery.js';

/** Presses heading text into the paper. */
const PRESS_FILTER = `
<svg aria-hidden="true" width="0" height="0" style="position:absolute">
  <filter id="${PRESS}" x="-3%" y="-15%" width="106%" height="140%" color-interpolation-filters="sRGB">
    <!-- Outside: a crease, then the lit lip that runs along the lower right. -->
    <feOffset in="SourceAlpha" dx="1.3" dy="1.9"></feOffset>
    <feGaussianBlur stdDeviation="0.8" result="low"></feGaussianBlur>
    <feFlood flood-color="#2b29282b"></feFlood>
    <feComposite in2="low" operator="in" result="crease"></feComposite>
    <feOffset in="SourceAlpha" dx="0.8" dy="1.2"></feOffset>
    <feGaussianBlur stdDeviation="0.3" result="next"></feGaussianBlur>
    <feFlood flood-color="#ffffff"></feFlood>
    <feComposite in2="next" operator="in" result="lip"></feComposite>
    <!-- Inside: what the upper left edges keep the light from. -->
    <feOffset in="SourceAlpha" dx="0.5" dy="0.7"></feOffset>
    <feGaussianBlur stdDeviation="0.35" result="lit"></feGaussianBlur>
    <feComposite in="SourceAlpha" in2="lit" operator="out" result="under"></feComposite>
    <feFlood flood-color="#1d1b1ac7"></feFlood>
    <feComposite in2="under" operator="in" result="shade"></feComposite>
    <feMerge>
      <feMergeNode in="crease"></feMergeNode>
      <feMergeNode in="lip"></feMergeNode>
      <feMergeNode in="SourceGraphic"></feMergeNode>
      <feMergeNode in="shade"></feMergeNode>
    </feMerge>
  </filter>
</svg>`;

/** Drawn as an album page in daylight. */
export const cardstock: Look = {draw: paper, icons: STAMPED, pictures: PAPER_PIECE, letters: EMBOSSED, extraParts: [MESSAGE_PART], css: BUSY_CSS + STATIONERY_CSS + TABS_CSS, defs: PRESS_FILTER};

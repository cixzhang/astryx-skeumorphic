import {bubbleTheme as built} from './bubble.js';
import {bubbleIndicators} from './indicators.js';

/** `astryx theme build` leaves a theme's indicators out of a single theme's module. */
export const bubbleTheme = {...built, indicators: bubbleIndicators};

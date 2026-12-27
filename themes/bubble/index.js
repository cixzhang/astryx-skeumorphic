import {bubbleTheme as built} from './bubble.js';
import {bubbleIcons} from './icons.js';
import {bubbleIndicators} from './indicators.js';

/**
 * `astryx theme build` leaves a theme's indicators out of a single theme's module,
 * and would have the icons bring in all of Cardstock.
 */
export const bubbleTheme = {...built, icons: bubbleIcons, indicators: bubbleIndicators};

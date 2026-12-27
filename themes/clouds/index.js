import {cloudsTheme as built} from './clouds.js';
import {cloudsIcons} from './icons.js';
import {cloudsIndicators} from './indicators.js';

/**
 * `astryx theme build` leaves a theme's indicators out of a single theme's module,
 * and would have the icons bring in all of Cardstock.
 */
export const cloudsTheme = {...built, icons: cloudsIcons, indicators: cloudsIndicators};

import {butterTheme as built} from './butter.js';
import {butterIcons} from './icons.js';
import {butterIndicators} from './indicators.js';

/**
 * `astryx theme build` leaves a theme's indicators out of a single theme's module,
 * and would have the icons bring in all of Cardstock.
 */
export const butterTheme = {...built, icons: butterIcons, indicators: butterIndicators};

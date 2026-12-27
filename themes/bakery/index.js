import {bakeryTheme as built} from './bakery.js';
import {bakeryIndicators} from './indicators.js';

/** `astryx theme build` leaves a theme's indicators out of a single theme's module. */
export const bakeryTheme = {...built, indicators: bakeryIndicators};

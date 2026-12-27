import {butterTheme as built} from './butter.js';
import {butterIndicators} from './indicators.js';

/** `astryx theme build` leaves a theme's indicators out of a single theme's module. */
export const butterTheme = {...built, indicators: butterIndicators};

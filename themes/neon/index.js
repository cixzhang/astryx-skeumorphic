import {neonTheme as built} from './neon.js';
import {neonIndicators} from './indicators.js';

/** `astryx theme build` leaves a theme's indicators out of a single theme's module. */
export const neonTheme = {...built, indicators: neonIndicators};

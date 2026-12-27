import {neonTheme as built} from './neon.js';
import {neonIcons} from './icons.js';
import {neonIndicators} from './indicators.js';

/**
 * `astryx theme build` leaves a theme's indicators out of a single theme's module,
 * and would have the icons bring in all of Cardstock.
 */
export const neonTheme = {...built, icons: neonIcons, indicators: neonIndicators};

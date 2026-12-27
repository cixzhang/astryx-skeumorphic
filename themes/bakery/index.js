import {bakeryTheme as built} from './bakery.js';
import {bakeryIcons} from './icons.js';
import {bakeryIndicators} from './indicators.js';

/**
 * `astryx theme build` leaves a theme's indicators out of a single theme's module,
 * and would have the icons bring in all of Cardstock.
 */
export const bakeryTheme = {...built, icons: bakeryIcons, indicators: bakeryIndicators};

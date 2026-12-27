import {potteryTheme as built} from './pottery.js';
import {potteryIcons} from './icons.js';
import {potteryIndicators} from './indicators.js';

/**
 * `astryx theme build` leaves a theme's indicators out of a single theme's module,
 * and would have the icons bring in all of Cardstock.
 */
export const potteryTheme = {...built, icons: potteryIcons, indicators: potteryIndicators};

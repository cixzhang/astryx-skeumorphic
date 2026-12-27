import {potteryTheme as built} from './pottery.js';
import {potteryIndicators} from './indicators.js';

/** `astryx theme build` leaves a theme's indicators out of a single theme's module. */
export const potteryTheme = {...built, indicators: potteryIndicators};

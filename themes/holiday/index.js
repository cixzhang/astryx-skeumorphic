import {holidayTheme as built} from './holiday.js';
import {holidayIcons} from './icons.js';
import {holidayIndicators} from './indicators.js';

/**
 * `astryx theme build` leaves a theme's indicators out of a single theme's module,
 * and would have the icons bring in all of Cardstock.
 */
export const holidayTheme = {...built, icons: holidayIcons, indicators: holidayIndicators};

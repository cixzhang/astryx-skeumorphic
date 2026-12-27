import {holidayTheme as built} from './holiday.js';
import {holidayIndicators} from './indicators.js';

/** `astryx theme build` leaves a theme's indicators out of a single theme's module. */
export const holidayTheme = {...built, indicators: holidayIndicators};

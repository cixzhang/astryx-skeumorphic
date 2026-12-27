import {cardstockTheme as built} from './cardstock.js';
import {cardstockIndicators} from './indicators.js';

/** `astryx theme build` leaves a theme's indicators out of a single theme's module. */
export const cardstockTheme = {...built, indicators: cardstockIndicators};

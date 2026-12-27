import {cardstockTheme as built} from './cardstock.js';
import {cardstockIcons} from './icons.js';
import {cardstockIndicators} from './indicators.js';

/**
 * `astryx theme build` leaves a theme's indicators out of a single theme's module.
 * The icons are kept out of it too: other themes extend that module, as
 * `themes/cardstock/base`, and with icons in it each would load all of Cardstock.
 */
export const cardstockTheme = {...built, icons: cardstockIcons, indicators: cardstockIndicators};

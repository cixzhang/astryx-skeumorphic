import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {cardstockTheme} from 'astryx-skeuomorphic/themes/cardstock';

/**
 * Lime and flour lead. Crust is kept for what you press or what is filling up,
 * and berry jam is the one fresh colour: whatever is chosen has some on it.
 * Before dawn the wall is blue, and what is on the bench is lit by the oven.
 */
const LIME: [light: string, dark: string] = ['#fbf7ee', '#3b3635'];
const JAM: [light: string, dark: string] = ['#9c2f50', '#b8446a'];
const CRUST: [light: string, dark: string] = ['#d6954a', '#c98a48'];
const EMBER: [light: string, dark: string] = ['#b23a1c', '#ad3a1e'];
const BAKED_INK = '#2e1a0d';

/** A domed top: light on its shoulder, paler down the sides. */
const dome =
  'inset 0 2px 3px light-dark(#fff8e699, #ffdfb02e), inset 0 -5px 7px light-dark(#fbe3b373, #f3cf9a1f)';
const side = 'color-mix(in oklab, var(--skeu-face), light-dark(#f3dcb0, #6a5138) 45%)';
/** The CSS stand-in for a bun, for dialogs and pages with no WebGL. */
const bun = (up: number) => `${dome}, 0 ${up}px 0 ${side}, 0 ${up + 1}px 1px var(--skeu-cast), 0 ${up + 4}px 7px var(--skeu-cast)`;

// `extends` replaces a nested state block whole when the key matches, so these
// spell the same state differently and add to the base's block instead.
const PRESS = ':is(:active,[data-astryx-press="on"]):where(:not(:disabled,[aria-disabled="true"]))';
const OFF = ':is([aria-disabled="true"],:disabled)';
const OWN = ':is(.astryx-button)';
/** Bread takes its time coming back, and rises a little too far. */
const RISE = 'linear(0, 0.12 8%, 0.42 20%, 0.78 33%, 1.06 47%, 1.16 58%, 1.1 70%, 0.99 86%, 1)';
/** Squeezed, its crust goes dull. */
const squash = {
  boxShadow: `inset 0 3px 8px var(--skeu-shade), inset 0 -3px 6px light-dark(#fbe3b340, #f3cf9a0f), 0 0 0 1px ${side}, 0 1px 3px var(--skeu-cast)`,
  transform: 'translateY(4px) scale(1.025, 0.95)', transitionDuration: '80ms', transitionTimingFunction: 'ease-out',
};
/** The top moves out from under a finger on its edge; this still catches it. */
const CATCH = {content: '""', position: 'absolute', inset: '-4px 0 0'};
const loaf = {
  boxShadow: bun(5),
  scale: '1',
  transitionProperty: 'transform, box-shadow, background-color, color, opacity',
  transitionDuration: '560ms, 560ms, 140ms, 140ms, 140ms',
  transitionTimingFunction: `${RISE}, ease-out, ease-out, ease-out, ease-out`,
  fontWeight: 'var(--font-weight-bold)',
};

/** An iron frame round glass, with the fire low behind it. */
const door = (heat: number, up: number) => ({
  backgroundImage:
    `radial-gradient(120% 90% at 50% 125%, rgb(255 122 40 / ${0.35 + heat * 0.4}), transparent 75%), linear-gradient(rgb(40 8 2 / 0.45), rgb(40 8 2 / 0.08))`,
  boxShadow:
    `inset 0 1px 0 #ffffff33, inset 0 0 0 4px var(--skeu-iron), inset 0 1px 3px 4px #1a0603a6, inset 0 -1px 2px 4px rgb(255 140 60 / ${0.2 + heat * 0.5}), ` +
    `0 ${up}px 0 color-mix(in oklab, var(--skeu-iron), #000 30%), 0 ${up + 2}px 4px var(--skeu-cast), 0 ${up + 2}px ${8 + heat * 10}px rgb(255 110 40 / ${0.1 + heat * 0.35})`,
});

/**
 * What opens above the page: a board with a limewashed face, a bare wood edge
 * and its own shadow. All CSS, so it is whole in its first frame.
 */
const edge = 'inset 0 1px 0 light-dark(#ffffff, #ffe2bd2b), inset 0 0 0 1px light-dark(#7a553014, #ffd9a812)';
const boarded = (wall: number, shadow: string) => `${edge}, 0 ${wall}px 0 var(--skeu-sheet-side), ${shadow}`;
const LIFTED_OFF = '0 6px 4px var(--skeu-cast), var(--shadow-med)';

/** A menu is a proving basket: a cane rim round a floured floor. */
const RIM = 5;
const TRAY_GAP = 7;
const ROW = 'var(--radius-inner)';
const tray = {
  borderRadius: `calc(${ROW} + ${TRAY_GAP}px)`,
  backgroundColor: 'var(--skeu-tray)',
  boxShadow:
    `inset 0 1px 1px light-dark(#ffffffcc, #ffe2bd33), inset 0 0 0 2px var(--skeu-coil), inset 0 0 0 2.5px var(--skeu-coil-gap), ` +
    `inset 0 0 0 ${RIM - 0.5}px var(--skeu-coil), inset 0 0 0 ${RIM}px var(--skeu-coil-gap), inset 0 3px 5px ${RIM - 1}px var(--skeu-shade), ` +
    `0 3px 0 var(--skeu-sheet-side), ${LIFTED_OFF}`,
};
/** Rows lie in it like dough. One puffs up under the pointer, and presses flat. */
const puffed = {
  backgroundColor: 'var(--skeu-puff)',
  boxShadow: 'inset 0 1px 1px light-dark(#ffffffcc, #ffe2bd2e), inset 0 -2px 3px light-dark(#e9c48c40, #0000001f), 0 1px 0 var(--skeu-sheet-side), 0 2px 3px var(--skeu-cast)',
};
const hollow = {
  backgroundColor: 'var(--skeu-well)',
  boxShadow: 'inset 0 2px 4px var(--skeu-well-shade), 0 1px 0 var(--skeu-light)',
};
const LIFTED = ':is(:hover,:focus,[data-highlighted]):where(:not([aria-disabled="true"]))';
const row = {
  borderRadius: ROW,
  [LIFTED]: puffed,
  [':is(:active,[data-astryx-press="on"]):where(:not([aria-disabled="true"]))']: {...hollow, transform: 'translateY(1px)'},
};

/** Chalkboard, in a thin wooden frame. */
const slate = 'inset 0 0 0 1.5px var(--skeu-frame), inset 0 2px 5px 1px #00000038, 0 2px 0 var(--skeu-sheet-side), 0 5px 4px var(--skeu-cast), var(--shadow-med)';
const icing = 'inset 0 1px 1px light-dark(#ffffffcc, #ffffff26), inset 0 -1px 2px light-dark(#5b3a2014, #0000002e), 0 1px 2px var(--skeu-cast)';

/** Buns that squash, boards, proving baskets, and one oven. */
export const bakeryTheme = defineTheme({
  name: 'bakery',
  extends: cardstockTheme,

  palette: themePalette({
    accent: '#9c2f50',
    neutral: '#7d7166',
    danger: '#b23a1c',
    recipe: 'astryx-oklch-v2',
  }),

  typography: {
    scale: {base: 15, ratio: 1.24},
    body: {family: 'Karla', fallbacks: 'system-ui, -apple-system, "Segoe UI", sans-serif', weight: 'normal'},
    heading: {family: 'Fraunces', fallbacks: '"Cooper Black", Georgia, serif', weight: 'semibold'},
  },
  motion: {fast: 130, medium: 320, slow: 800, ratio: 0.75},

  localTokens: {
    '--skeu-rim-shade': '0%',
    '--skeu-side-shade': '0%',
    '--skeu-tint': '16%',
    '--skeu-light': ['#ffffffcc', '#ffe2bd1a'],
    '--skeu-key-light': ['#fff8e6b3', '#ffdfb02e'],
    '--skeu-shade': ['#5b3a201f', '#00000047'],
    '--skeu-cast': ['#5b3a202e', '#0b0b1266'],

    '--skeu-ground-texture': 'none',
    '--skeu-ground-size': 'auto',
    '--skeu-sheet-texture': 'none',
    '--skeu-sheet-sheen': 'none',
    '--skeu-sheet-depth': '5px',
    /** Bare wood, where a board was not washed. */
    '--skeu-sheet-side': ['#e6cfa9', '#6b5038'],
    '--skeu-edge': ['#5b3a2014', '#00000040'],
    '--skeu-score': ['#5b3a2026', '#00000073'],

    /** A plain bun, before anything is brushed on it. */
    '--skeu-key': ['#ebc890', '#7a5c40'],
    '--skeu-key-texture': 'none',
    '--skeu-key-sheen': 'none',
    '--skeu-key-sheen-down': 'none',
    '--skeu-travel': '4px',
    '--skeu-knob': ['#dca45c', '#c98a48'],
    '--skeu-knob-scale': '1.35',
    '--skeu-crust': CRUST,
    '--skeu-dough': ['#f6e6c6', '#a98a66'],
    '--skeu-biscuit': ['#d9ae72', '#8f6a45'],
    '--skeu-iron': ['#3d3836', '#2a2727'],

    /** The floured floor of a basket, and the cane it is coiled from. */
    '--skeu-well': ['#f0e8d8', '#2a2727'],
    '--skeu-well-shade': ['#5b3a2033', '#00000080'],
    '--skeu-well-rim': ['#5b3a201a', '#00000033'],
    '--skeu-cane': ['#dcc39a', '#66503b'],
    '--skeu-coil': ['#ead6b3', '#5d4a38'],
    '--skeu-coil-gap': ['#cfb287', '#3c3028'],
    '--skeu-groove': '14px',
    '--skeu-tray': ['#f7f0e2', '#353130'],
    '--skeu-puff': ['#fffaf0', '#57493d'],
    '--skeu-frame': ['#b08d62', '#8a6a4a'],
  },

  tokens: {
    '--font-weight-normal': '450',
    '--color-background-body': ['#ece6db', '#262a33'],
    '--color-background-surface': LIME,
    '--color-background-card': LIME,
    '--color-background-popover': ['#fdfaf3', '#433c39'],
    '--color-background-inverted': ['#3f4744', '#4a5452'],
    '--color-overlay': ['#4035297a', '#0b0d13b8'],
    '--color-background-muted': ['#f0e8d8', '#2c2b2e'],
    '--color-text-primary': ['#35261c', '#f6ece0'],
    '--color-text-secondary': ['#625043', '#cbbfb3'],
    '--color-text-disabled': ['#9c8f83', '#827a75'],
    '--color-accent': JAM,
    '--color-on-accent': ['#ffffff', '#ffffff'],
    '--color-text-accent': ['#8a2745', '#f5b3c6'],
    '--color-icon-accent': ['#8a2745', '#f5b3c6'],
    '--color-accent-muted': ['#f3dcdf', '#5a3441'],
    '--focus-outline-color': ['#9c2f50', '#f0a3ba'],
    '--color-error': EMBER,
    '--color-on-error': ['#fff4e8', '#fff4e8'],
    '--color-border': ['#5b3a2017', '#ffe2bd14'],
    '--color-border-control': ['#c9b698', '#6f6055'],
    '--radius-inner': '9px',
    '--radius-element': '14px',
    // A bun's radius plus the board's padding would be 30; a board is squarer.
    '--radius-container': '20px',
    '--shadow-low': '0 1px 2px light-dark(#5b3a201f, #0b0b1259), 1px 5px 9px light-dark(#5b3a2024, #0b0b1259)',
    '--shadow-med': '0 2px 3px light-dark(#5b3a201f, #0b0b1259), 2px 10px 18px light-dark(#5b3a202e, #0b0b1273)',
    '--shadow-high': '0 4px 8px light-dark(#5b3a201f, #0b0b1259), 4px 22px 44px light-dark(#5b3a2042, #0b0b1299)',
  },

  components: {
    heading: {base: {fontVariationSettings: '"SOFT" 100', letterSpacing: '-0.01em'}},

    // Room for a bun's near side, clear of the board's own edge.
    card: {base: {paddingBlockEnd: 'calc(var(--spacing-4) + 6px)'}},

    // ---- What opens above the page ------------------------------------------
    dialog: {
      base: {paddingBlockEnd: 'calc(var(--spacing-4) + 6px)', boxShadow: boarded(6, 'var(--shadow-high)')},
    },
    drawer: {
      'side:end': {
        borderStartStartRadius: 'var(--radius-container)', borderEndStartRadius: 'var(--radius-container)',
        boxShadow: `${edge}, -5px 0 0 var(--skeu-sheet-side), var(--shadow-high)`,
      },
      'side:start': {
        borderStartEndRadius: 'var(--radius-container)', borderEndEndRadius: 'var(--radius-container)',
        boxShadow: `${edge}, 5px 0 0 var(--skeu-sheet-side), var(--shadow-high)`,
      },
    },
    'mobile-nav-drawer': {base: {boxShadow: `${edge}, var(--shadow-high)`}},
    'bottom-sheet': {base: {boxShadow: `${edge}, 0 -4px 0 var(--skeu-sheet-side), var(--shadow-high)`}},
    'bottom-sheet-handle': {base: {'::before': {height: '6px', ...hollow}}},
    popover: {base: {boxShadow: boarded(4, LIFTED_OFF), ':has(> .astryx-dropdown-menu)': tray}},
    'hover-card': {base: {boxShadow: boarded(4, LIFTED_OFF)}},
    'dropdown-menu': {'presentation:popover': {borderRadius: tray.borderRadius, padding: `${TRAY_GAP}px`, boxShadow: 'none'}},
    'context-menu': {base: {...tray, padding: `${TRAY_GAP}px`}},
    // Core pads these lists itself, so the basket adds only what is missing.
    'selector-popup': {base: {...tray, padding: '3px 2px'}},
    'multi-selector-popup': {base: {...tray, padding: '3px'}},
    'typeahead-popup': {base: {...tray, padding: '3px'}},
    'complex-selector-popup': {base: {boxShadow: boarded(4, LIFTED_OFF)}},
    'dropdown-menu-item': {base: row},
    'selector-option-row': {base: row, selected: {...hollow, [LIFTED]: puffed}},
    'multi-selector-option': {base: row, selected: {boxShadow: 'none', [LIFTED]: puffed}},
    'typeahead-option': {base: row},
    'selector-check': {base: {color: 'var(--color-icon-accent)'}},
    tooltip: {base: {color: '#f8f3e8', borderRadius: '10px', boxShadow: slate}},
    toast: {
      base: {borderRadius: '18px', boxShadow: slate},
      'type:error': {...door(0.15, 3), backgroundColor: 'var(--color-error)'},
    },

    // ---- Buns, and the oven --------------------------------------------------
    button: {
      base: {...loaf, '::after': CATCH, [PRESS]: squash, [OFF]: {boxShadow: bun(3), transform: 'translateY(2px)'}},
      'variant:primary': {'--skeu-face': 'var(--skeu-crust)', color: BAKED_INK},
      'variant:destructive': {
        ...door(0, 4),
        ':hover': {...door(0.6, 4), backgroundColor: 'var(--color-error)'},
        [PRESS]: {...door(1, 2), transform: 'translateY(2px)'},
        [OFF]: {...door(0, 3), filter: 'saturate(0.2)', transform: 'none'},
      },
      'variant:ghost': {
        boxShadow: 'none',
        [PRESS]: {boxShadow: 'inset 0 2px 4px var(--skeu-shade)', transform: 'none'}, [OFF]: {boxShadow: 'none', transform: 'none'},
      },
    },
    'toggle-button': {
      base: {[OWN]: loaf, [`${OWN}::after`]: CATCH, [OWN + PRESS]: squash},
      // Pressed, it is toasted, and stays part of the way down.
      'isPressed:true': {
        [OWN]: {backgroundColor: 'var(--skeu-crust)', color: BAKED_INK, fontWeight: 'var(--font-weight-bold)', boxShadow: bun(2), transform: 'translateY(2px)'},
        [`${OWN}:hover`]: {backgroundColor: 'var(--skeu-crust)', boxShadow: bun(2), transform: 'translateY(2px)'},
      },
    },
    'slider-thumb': {base: {boxShadow: `${dome}, 0 2px 0 ${side}, 0 4px 5px var(--skeu-cast)`}},
    'switch-thumb': {
      base: {
        boxShadow: `${dome}, 0 1px 2px var(--skeu-cast)`,
        transitionDuration: '320ms',
        transitionTimingFunction: 'linear(0, 0.3 16%, 0.78 32%, 1.04 48%, 1.06 58%, 1.01 76%, 1)',
      },
    },

    // ---- Dough, jam and icing ------------------------------------------------
    'progress-bar-fill': {
      base: {borderRadius: '999px', backgroundColor: 'var(--skeu-crust)', backgroundImage: 'linear-gradient(90deg, var(--skeu-dough), transparent 80%)', boxShadow: dome},
    },
    tab: {selected: {backgroundColor: 'transparent', backgroundImage: 'none', boxShadow: 'none', fontWeight: 'var(--font-weight-bold)'}},
    'tab-list': {
      base: {
        backgroundImage: 'linear-gradient(var(--skeu-score), var(--skeu-score)), linear-gradient(var(--skeu-light), var(--skeu-light))',
        backgroundPosition: '0 calc(100% - 1px), 0 100%',
      },
    },
    'tab-indicator': {base: {height: '4px', borderRadius: '4px', backgroundColor: 'var(--color-accent)', boxShadow: 'inset 0 1px 1px light-dark(#ffffff73, #ffffff40)'}},
    token: {base: {borderRadius: '999px', boxShadow: icing}},
    badge: {base: {borderRadius: '999px', boxShadow: icing}},
    avatar: {base: {boxShadow: '0 0 0 1px var(--skeu-biscuit), 0 2px 3px var(--skeu-cast)'}},
    'status-dot': {base: {backgroundImage: 'none', boxShadow: 'inset 0 1px 1px #ffffff66, 0 1px 1px var(--skeu-cast)'}},
    'kbd-key': {base: {'--skeu-face': 'var(--skeu-puff)', borderWidth: '0', paddingInline: '7px'}},
    'pagination-item': {selected: {'--skeu-face': 'var(--skeu-key)', backgroundColor: 'var(--skeu-face)', boxShadow: `${dome}, 0 2px 0 ${side}, 0 3px 4px var(--skeu-cast)`}},
    'calendar-day': {selected: {boxShadow: 'inset 0 1px 2px #ffffff66, inset 0 -2px 3px #0000001f, 0 1px 3px var(--skeu-cast)'}},
    'calendar-range': {
      base: {
        backgroundColor: 'var(--color-accent-muted)',
        backgroundImage: 'linear-gradient(var(--skeu-shade), transparent 24%)',
        ':not([data-end])': {marginInlineEnd: '-1px'},
      },
    },
    'chat-message-bubble': {
      'variant:filled': {borderRadius: '18px'},
      'variant:filled+sender:user': {backgroundColor: 'var(--color-accent-muted)'},
    },
    'chat-composer': {
      base: {
        boxShadow: 'none',
        ':is(*) > [data-astryx-field-frame]': {backgroundColor: 'var(--skeu-well)', boxShadow: 'inset 0 2px 5px var(--skeu-well-shade), 0 1px 0 var(--skeu-light)'},
      },
    },
    'step-bar': {
      base: {backgroundColor: 'var(--skeu-well)', ':is([data-orientation="horizontal"] *)': {height: '12px', marginBlockEnd: '4px'}},
    },
  },
});

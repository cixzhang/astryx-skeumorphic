import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {defineSyntaxTheme} from '@astryxdesign/core/theme/syntax';
import {cardstockTheme} from 'astryx-skeuomorphic/themes/cardstock/base';
import {dataColors} from 'astryx-skeuomorphic/themes/cardstock/dataColors';
import {bakeryIndicators} from './indicators.js';
import {marks, steps} from './marks.js';

/**
 * A clean, bright bakery: white walls, white counters, and bread as the only
 * colour. What is chosen is baked browner. Red is kept for the oven, and the
 * iced biscuits people get for a picture are the one playful thing.
 */
const COUNTER: [light: string, dark: string] = ['#fefdfb', '#32302f'];
const CRUST: [light: string, dark: string] = ['#d6954a', '#c2833f'];
const EMBER: [light: string, dark: string] = ['#b23a1c', '#ad3a1e'];
/** What the oven writes with. */
const CHAR = '#34190a';
/** Words browned into bread: sharp ink, and light on the lower lip of each cut. */
const BAKED = {color: CHAR, textShadow: '0 1px 0 light-dark(#fff1cf8c, #ffdca04d)'};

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
 * What opens above the page is another counter top, with the same painted edge.
 * The scene draws these too; this is the look without it.
 */
const edge = 'inset 0 1px 0 light-dark(#ffffff, #ffffff1f), inset 0 0 0 1px light-dark(#4038300f, #ffffff0a)';
const boarded = (wall: number, shadow: string) => `${edge}, 0 ${wall}px 0 var(--skeu-sheet-side), ${shadow}`;
/** Words on a bun that is off, or that only a plain spinner stands on: an Astryx too old for the dough. */
const UNLIT = {
  [`${OFF}:where(:not([aria-busy="true"]))`]: {color: `light-dark(${CHAR}, #f8ead2)`, textShadow: 'none'},
  ':is([aria-busy="true"]):has(.astryx-spinner):not(:has(.skeu-dough))': {textShadow: 'none'},
};
const LIFTED_OFF = '0 6px 4px var(--skeu-cast), var(--shadow-med)';

/** Room between a menu's edge and its rows. */
const TRAY_GAP = 6;
const ROW = 'var(--radius-inner)';
const tray = {borderRadius: `calc(${ROW} + ${TRAY_GAP}px)`, boxShadow: boarded(3, LIFTED_OFF)};
/** A row puffs up under the pointer, and presses flat. */
const puffed = {
  backgroundColor: 'var(--skeu-puff)',
  boxShadow: 'inset 0 1px 1px light-dark(#ffffffcc, #ffffff1f), inset 0 -2px 3px light-dark(#e9c48c33, #0000001f), 0 1px 2px var(--skeu-cast)',
};
const hollow = {
  backgroundColor: 'var(--skeu-well)',
  boxShadow: 'inset 0 2px 4px var(--skeu-well-shade), 0 1px 0 var(--skeu-glint)',
};
const LIFTED = ':is(:hover,:focus,[data-highlighted]):where(:not([aria-disabled="true"]))';
const row = {
  borderRadius: ROW,
  [LIFTED]: puffed,
  [':is(:active,[data-astryx-press="on"]):where(:not([aria-disabled="true"]))']: {...hollow, transform: 'translateY(1px)'},
};

/** A slice of toast: crumb inside a baked crust, on its own shadow. */
const toast = (rind: number) => ({
  ...BAKED,
  backgroundColor: 'var(--skeu-toast)',
  backgroundImage: 'radial-gradient(90% 120% at 30% 20%, transparent 40%, #b5713a26)',
  boxShadow: `inset 0 0 0 ${rind}px var(--skeu-crust), inset 0 0 5px ${rind}px #b5713a59, 0 ${rind - 1}px 0 color-mix(in oklab, var(--skeu-crust), #3a1c08 32%), 0 ${rind + 2}px 5px var(--skeu-cast), var(--shadow-med)`,
});
/** A mooncake without WebGL: flutes round the rim, and a golden groove inside it. */
const mooncake = {
  backgroundColor: 'var(--skeu-crust)',
  backgroundImage:
    'linear-gradient(var(--skeu-crust), var(--skeu-crust)), repeating-conic-gradient(var(--skeu-gold) 0 15deg, var(--skeu-crust) 15deg 30deg)',
  backgroundSize: 'calc(100% - 5px) calc(100% - 5px), 100% 100%',
  backgroundPosition: 'center',
  backgroundRepeat: 'no-repeat',
  boxShadow: 'inset 0 1px 1px #ffefc880, 0 1px 0 #7a451a, 0 2px 2px var(--skeu-cast)',
};
const icing = 'inset 0 1px 1px light-dark(#ffffffcc, #ffffff26), inset 0 -1px 2px light-dark(#5b3a2014, #0000002e), 0 1px 2px var(--skeu-cast)';

/** Bread on white counters: buns, toast, mooncakes and one oven. */
export const bakeryTheme = defineTheme({
  name: 'bakery',
  extends: cardstockTheme,
  indicators: bakeryIndicators,

  palette: themePalette({
    accent: '#8a5424',
    neutral: '#77736e',
    danger: '#b23a1c',
    recipe: 'astryx-oklch-v2',
  }),

  typography: {
    scale: {base: 15, ratio: 1.22},
    body: {family: 'Cabin', fallbacks: 'system-ui, -apple-system, "Segoe UI", sans-serif', weight: 'normal'},
    heading: {family: 'Solway', fallbacks: 'Rockwell, "Roboto Slab", Georgia, serif', weight: 'bold'},
  },
  motion: {fast: 130, medium: 320, slow: 800, ratio: 0.75},

  // Four inks for code, on a well. The rest is in the theme's text colours.
  syntax: defineSyntaxTheme({
    name: 'bakery',
    tokens: {
      keyword: ['#85461a', '#e3b070'],
      tag: ['#85461a', '#e3b070'],
      string: ['#505a22', '#c3c98c'],
      number: ['#8e3d2a', '#eda58d'],
      constant: ['#8e3d2a', '#eda58d'],
      function: ['#64452b', '#d9c3a5'],
      type: ['#64452b', '#d9c3a5'],
      attribute: ['#64452b', '#d9c3a5'],
      variable: 'var(--color-text-primary)',
      property: 'var(--color-text-primary)',
      operator: 'var(--color-text-secondary)',
      punctuation: 'var(--color-text-secondary)',
      comment: 'var(--color-text-secondary)',
      background: 'var(--skeu-well)',
    },
  }),

  localTokens: {
    '--skeu-rim-shade': '0%',
    '--skeu-side-shade': '0%',
    // Coloured cards are told apart by a breath of colour, and no more.
    '--skeu-tint': '4%',
    '--skeu-glint': ['#ffffffe6', '#ffffff12'],
    '--skeu-key-light': ['#fff8e6b3', '#ffdfb02e'],
    '--skeu-shade': ['#4038301a', '#00000047'],
    '--skeu-cast': ['#40383026', '#00000066'],

    '--skeu-ground-texture': 'none',
    '--skeu-ground-size': 'auto',
    '--skeu-sheet-texture': 'none',
    '--skeu-sheet-sheen': 'none',
    '--skeu-sheet-depth': '4px',
    /** The edge of a painted counter. */
    '--skeu-sheet-side': ['#efede9', '#201f1e'],
    '--skeu-edge': ['#40383012', '#00000040'],
    '--skeu-score': ['#4038301f', '#00000073'],

    /** A plain bun, before anything is brushed on it. */
    '--skeu-key': ['#ebc890', '#bd9666'],
    '--skeu-key-texture': 'none',
    '--skeu-key-sheen': 'none',
    '--skeu-key-sheen-down': 'none',
    '--skeu-travel': '4px',
    '--skeu-knob': ['#e3b06a', '#d0a060'],
    '--skeu-knob-scale': '1.35',
    '--skeu-crust': CRUST,
    '--skeu-accent-face': CRUST,
    '--skeu-gold': ['#f0c27c', '#dda65c'],
    '--skeu-dough': ['#f6e6c6', '#b59670'],
    '--skeu-toast': ['#f5dcac', '#d9b27a'],
    '--skeu-toasted': ['#b0692f', '#a3642f'],
    '--skeu-char': CHAR,
    '--skeu-biscuit': ['#dbb078', '#a87f52'],
    '--skeu-iron': ['#3d3a38', '#1d1c1c'],

    /** Biscuits are iced in whatever colour there is. */
    '--skeu-icing-plain': ['#fffaf0', '#6b5a48'],
    '--skeu-icing-rose': ['#f8d8e4', '#7a4259'],
    '--skeu-icing-lemon': ['#f8eac4', '#73592a'],
    '--skeu-icing-mint': ['#d6edd5', '#41663f'],
    '--skeu-icing-apricot': ['#fae0c4', '#7f5230'],
    '--skeu-icing-sea': ['#d3ece4', '#33635f'],

    '--skeu-well': ['#f0eeea', '#232221'],
    '--skeu-well-shade': ['#4038302b', '#00000080'],
    '--skeu-well-rim': ['#40383014', '#00000033'],
    '--skeu-groove': '14px',
    '--skeu-puff': ['#faf0dd', '#4a4037'],
  },

  tokens: {
    ...dataColors(0.11, 0, {blue: [274, 0.075, 0.42, 0.62], orange: [66, 0.125, 0.66, 0.82]}),
    '--color-text-success': ['#5a6b2c', '#bccb90'],
    '--color-icon-primary': ['#34190a', '#f1eeea'],
    '--color-icon-secondary': ['#6b4a32', '#bda287'],
    '--color-text-warning': ['#7c5319', '#e9c27e'],
    '--color-icon-warning': ['#b06a12', '#eab75e'],
    '--color-text-error': ['#a32c0b', '#f0b39c'],
    '--color-success': ['#61722d', '#61722d'],
    '--color-warning': ['#dca850', '#dca850'],
    '--font-weight-normal': '450',
    '--color-background-body': ['#f7f6f3', '#262525'],
    '--color-background-surface': COUNTER,
    '--color-background-card': COUNTER,
    '--color-background-popover': ['#fefdfb', '#383635'],
    '--color-background-inverted': ['#f5dcac', '#d9b27a'],
    '--color-overlay': ['#3a353066', '#0a0a0ab3'],
    '--color-background-muted': ['#f0eeea', '#232221'],
    '--color-text-primary': ['#2f2620', '#f1eeea'],
    '--color-text-secondary': ['#625b55', '#c2bdb8'],
    '--color-text-disabled': ['#99948e', '#7f7b77'],
    '--color-accent': ['#8a5424', '#d8a566'],
    '--color-on-accent': ['#ffffff', '#2b1708'],
    '--color-text-accent': ['#7b4a1f', '#e6bd87'],
    '--color-icon-accent': ['#7b4a1f', '#e6bd87'],
    '--color-accent-muted': ['#f6e9d2', '#4d4136'],
    '--focus-outline-color': ['#8a5424', '#e6bd87'],
    '--color-error': EMBER,
    '--color-on-error': ['#fff4e8', '#fff4e8'],
    '--color-border': ['#40383014', '#ffffff12'],
    '--color-border-control': ['#c9c5bf', '#65615d'],
    '--color-skeleton': ['#ebe9e5', '#3d3b3a'],
    // Status and labels keep a hint of their colour, so they still mean something.
    '--color-success-muted': ['#4d8a4a26', '#7fae7a30'],
    '--color-warning-muted': ['#d9a53b2b', '#d9a53b30'],
    '--color-error-muted': ['#b23a1c24', '#e07a5a33'],
    '--color-info-muted': ['#5b7f9e26', '#87a9c530'],
    '--color-on-success-muted': ['#2f5a2e', '#b5d6b0'],
    '--color-on-warning-muted': ['#5c4212', '#ebd09a'],
    '--color-on-error-muted': ['#8a2b14', '#f5b5a0'],
    '--color-on-info-muted': ['#34526b', '#b7d0e2'],
    '--color-text-blue': ['#3a4d5e', '#c6d5e0'],
    '--color-text-cyan': ['#35505a', '#c2d8dd'],
    '--color-text-green': ['#3a5238', '#c8dcc4'],
    '--color-text-orange': ['#69411f', '#ecccae'],
    '--color-text-pink': ['#644048', '#e8cbd1'],
    '--color-text-purple': ['#524860', '#d6cee2'],
    '--color-text-red': ['#7d3322', '#f0bfb1'],
    '--color-text-teal': ['#35524e', '#c0dad5'],
    '--color-text-yellow': ['#5c4a1f', '#e6d6ab'],
    '--radius-inner': '9px',
    '--radius-element': '14px',
    '--radius-container': '20px',
    '--shadow-low': '0 1px 2px light-dark(#40383024, #00000059), 0 4px 8px light-dark(#40383014, #00000047)',
    '--shadow-med': '0 2px 3px light-dark(#4038301f, #00000059), 1px 8px 16px light-dark(#40383026, #00000066)',
    '--shadow-high': '0 4px 8px light-dark(#4038301f, #00000059), 2px 20px 40px light-dark(#40383038, #00000099)',
  },

  components: {
    ...marks,
    'step-indicator': {base: steps},
    // Stamped, and browned a little: one crisp line of light and no blur.
    heading: {base: {'--color-text-primary': 'light-dark(#4a2a14, #f3e3cb)', textShadow: '0 1px 0 light-dark(#ffffff, #00000099)'}},

    // Room for a bun's near side, clear of the counter's own edge.
    card: {base: {paddingBlockEnd: 'calc(var(--spacing-4) + 6px)'}},

    // ---- What opens above the page ------------------------------------------
    dialog: {
      base: {paddingBlockEnd: 'calc(var(--spacing-4) + 6px)', boxShadow: boarded(6, 'var(--shadow-high)')},
    },
    // The panel inside paints its own flat colour, which would hide the drawing.
    drawer: {
      base: {':is(*) > *': {backgroundColor: 'transparent'}},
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
    'bottom-sheet': {base: {':is(*) > *': {backgroundColor: 'transparent'}, boxShadow: `${edge}, 0 -4px 0 var(--skeu-sheet-side), var(--shadow-high)`}},
    'bottom-sheet-handle': {base: {'::before': {height: '6px', ...hollow}}},
    popover: {base: {boxShadow: boarded(4, LIFTED_OFF), ':has(> .astryx-dropdown-menu)': tray}},
    'hover-card': {base: {boxShadow: boarded(4, LIFTED_OFF)}},
    'dropdown-menu': {'presentation:popover': {borderRadius: tray.borderRadius, padding: `${TRAY_GAP}px`, boxShadow: 'none'}},
    'context-menu': {base: {...tray, padding: `${TRAY_GAP}px`}},
    // Core pads these lists itself, so the tray adds only what is missing.
    'selector-popup': {base: {...tray, padding: '2px 1px'}},
    'multi-selector-popup': {base: {...tray, padding: '2px'}},
    'typeahead-popup': {base: {...tray, padding: '2px'}},
    'complex-selector-popup': {base: {boxShadow: boarded(4, LIFTED_OFF)}},
    'dropdown-menu-item': {base: row},
    'selector-option-row': {base: row, selected: {...hollow, [LIFTED]: puffed}},
    'multi-selector-option': {base: row, selected: {boxShadow: 'none', [LIFTED]: puffed}},
    'typeahead-option': {base: row},
    'selector-check': {base: {color: 'var(--color-icon-accent)'}},
    tooltip: {base: {...toast(3), borderRadius: '10px'}},
    // Only words, with nothing round them to leave room for.
    'field-status': {'variant:attached': {paddingBlockEnd: '0'}, 'variant:detached': {paddingBlock: 'var(--spacing-1) 0'}},
    toast: {
      base: {...toast(5), borderRadius: '16px', fontWeight: 'var(--font-weight-medium)', ':is(*) *': {color: CHAR}},
      'type:error': {...door(0.15, 3), backgroundColor: 'var(--color-error)', textShadow: 'none', ':is(*) *': {color: 'var(--color-on-error)'}},
    },

    // ---- Buns, and the oven --------------------------------------------------
    button: {
      base: {...loaf, '::after': CATCH, [PRESS]: squash, [OFF]: {boxShadow: bun(3), transform: 'translateY(2px)'}},
      'variant:primary': {'--skeu-face': 'var(--skeu-crust)', ...BAKED, ...UNLIT},
      'variant:secondary': {...BAKED, ...UNLIT},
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
      base: {[OWN]: {...loaf, ...BAKED, backgroundColor: 'var(--skeu-key)'}, [`${OWN}::after`]: CATCH, [OWN + PRESS]: squash},
      // Pressed, it is toasted, and stays part of the way down.
      'isPressed:true': {
        [OWN]: {backgroundColor: 'var(--skeu-crust)', ...BAKED, fontWeight: 'var(--font-weight-bold)', boxShadow: bun(2), transform: 'translateY(2px)'},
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

    // ---- What is chosen ------------------------------------------------------
    // A slice in its tray, with the word burnt into it. The slice shows some of
    // its near side, so its middle is a little above the middle of the tray.
    'segmented-control-item': {
      selected: {
        ...toast(2),
        color: '#3a1804',
        textShadow: '0 0 1px #6b300a8c, 0 0 5px #a85a1c80, 0 1px 0 #ffe9bd59',
        fontWeight: 'var(--font-weight-bold)',
        paddingBlockEnd: '2px',
      },
    },
    switch: {checked: {backgroundColor: 'var(--skeu-toasted)'}},
    'checkbox-indicator': {
      checked: {...mooncake, ':is(*) > *': {color: CHAR, filter: 'drop-shadow(0 0.7px 0 #ffe6b0b3)'}},
    },
    'radio-indicator': {checked: mooncake},
    // The mould's pressed centre.
    'radio-indicator-dot': {base: {backgroundColor: CHAR, boxShadow: 'inset 0 1px 1px #00000080, 0 1px 0 #ffe6b099'}},
    'selectable-card': {
      'selected:true': {boxShadow: `${edge}, 0 0 0 2px var(--skeu-crust), 0 5px 0 1px var(--skeu-sheet-side), var(--shadow-low)`, transform: 'none'},
    },

    // ---- Dough and icing -----------------------------------------------------
    'progress-bar-fill': {
      base: {borderRadius: '999px', backgroundColor: 'var(--skeu-crust)', backgroundImage: 'linear-gradient(90deg, var(--skeu-dough), transparent 80%)', boxShadow: dome},
      // Left in too long.
      'variant:error': {backgroundColor: 'light-dark(#6f2a1a, #b0452e)'},
    },
    tab: {selected: {backgroundColor: 'transparent', backgroundImage: 'none', boxShadow: 'none', fontWeight: 'var(--font-weight-bold)'}},
    'tab-list': {
      base: {
        backgroundImage: 'linear-gradient(var(--skeu-score), var(--skeu-score)), linear-gradient(var(--skeu-glint), var(--skeu-glint))',
        backgroundPosition: '0 calc(100% - 1px), 0 100%',
      },
    },
    'tab-indicator': {base: {height: '4px', borderRadius: '4px', backgroundColor: 'var(--color-accent)', boxShadow: 'inset 0 1px 1px light-dark(#ffffff73, #ffffff40)'}},
    token: {base: {borderRadius: '999px', boxShadow: icing}},
    badge: {base: {borderRadius: '999px', boxShadow: icing}},
    avatar: {base: {boxShadow: '0 0 0 1px var(--skeu-biscuit), 0 2px 3px var(--skeu-cast)'}},
    'avatar-group-overflow': {base: {color: CHAR}},
    'status-dot': {base: {backgroundImage: 'none', boxShadow: 'inset 0 1px 1px #ffffff66, 0 1px 1px var(--skeu-cast)'}},
    'kbd-key': {base: {'--skeu-face': 'light-dark(#ffffff, #454241)', borderWidth: '0', paddingInline: '7px'}},
    'pagination-item': {selected: {'--skeu-face': 'var(--skeu-key)', ...BAKED, backgroundColor: 'var(--skeu-face)', boxShadow: `${dome}, 0 2px 0 ${side}, 0 3px 4px var(--skeu-cast)`}},
    'calendar-day': {selected: {'--skeu-face': 'var(--skeu-crust)', ...mooncake, ...BAKED, fontWeight: 'var(--font-weight-bold)', borderRadius: '50%'}},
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
        ':is(*) > [data-astryx-field-frame]': {backgroundColor: 'var(--skeu-well)', boxShadow: 'inset 0 2px 5px var(--skeu-well-shade), 0 1px 0 var(--skeu-glint)'},
      },
    },
    'step-bar': {
      base: {backgroundColor: 'var(--skeu-well)', ':is([data-orientation="horizontal"] *)': {height: '12px', marginBlockEnd: '4px'}},
    },
  },
});

import {themePalette} from '@astryxdesign/core/palette';
import {defineSyntaxTheme, defineTheme, tokenDefaults, type ComponentStyleMap, type StyleOverrides} from '@astryxdesign/core/theme';
import {cardstockTheme} from 'astryx-skeuomorphic/themes/cardstock/base';
import {butterIndicators} from './indicators.js';
import {marks, steps} from './marks.js';

/*
 * The colours, type and sizes are those of Astryx's own Butter theme,
 * @astryxdesign/theme-butter. Copyright (c) Meta Platforms, Inc. and
 * affiliates, MIT licence. What is new here is the material.
 */
const NEUTRAL = {
  light: {15: '#1d1c11', 30: '#4a4732', 45: '#605f52', 60: '#89877a', 70: '#adac9e', 75: '#c7c4b2', 80: '#d6d3b8', 85: '#e5e3d4', 90: '#f3f2e2', 95: '#fdfbe4', 100: '#ffffff'},
  dark: {5: '#131107', 10: '#261a13', 15: '#2e2117', 20: '#3a2a1f', 35: '#49473b', 40: '#725538', 45: '#605f52', 55: '#79786a', 60: '#939184', 70: '#adac9e', 80: '#d6d3b8', 90: '#f3f2e2', 95: '#fdfbe4'},
};
const BLUE = '#225bff';
const DEEP_BLUE = '#194ce8';
const YELLOW = '#fdee8c';
const PALE_YELLOW = '#fff7c0';
/** What a field is scooped out of shows through, a little deeper: a white sheet, or the yellow page. */
const HOLLOW = '#deb60029';
/** For what is no field: a muted card, code, and the groove a selection slides in. */
const TRAY = `light-dark(#d2ab0029, ${NEUTRAL.dark[15]})`;
const INK = NEUTRAL.light[15];
const QUIET_INK = NEUTRAL.light[45];
/** The same on a code block, which is a shade darker than a card. */
const CODE_INK = '#57564b';
/** Blue by day, butter by lamplight: Butter's own accent. */
const ACCENT: [light: string, dark: string] = [BLUE, YELLOW];

/** Each family's pastel, its edge, and its ink. The same in both modes. */
const FAMILIES = {
  blue: ['#dbe1ff', '#bdc5eb', '#203a6c'],
  cyan: ['#a9eff0', '#8dd2d3', '#004649'],
  green: ['#caeec8', '#a2d7a0', '#004a05'],
  orange: ['#ffdcb6', '#f2bd81', '#622e00'],
  pink: ['#ffd5fb', '#f0b3e8', '#6c0a68'],
  purple: ['#f2daff', '#ddb9f6', '#52237b'],
  red: ['#ffd9cf', '#ffb09b', '#6f1400'],
  teal: ['#b0f0d7', '#94d3bb', '#00482d'],
  yellow: ['#f0df72', '#bfae35', '#443c00'],
} as const;
const familyTokens = Object.fromEntries(
  Object.entries(FAMILIES).flatMap(([name, [background, border, ink]]) => [
    [`--color-background-${name}`, background],
    [`--color-border-${name}`, border],
    [`--color-icon-${name}`, ink],
    [`--color-text-${name}`, ink],
  ]),
);

// `extends` replaces a nested state block whole when the key matches, so these
// spell the same state differently and add to the base's block instead.
const PRESS = ':is(:active,[data-astryx-press="on"]):where(:not(:disabled,[aria-disabled="true"]))';
const OFF = ':is([aria-disabled="true"],:disabled)';
const OWN = ':is(.astryx-button)';

/** What light turns into on its way through an edge: deeper and yellower. */
const EDGE = 'var(--skeu-sheet-side)';
const deeper = (color: string) => `color-mix(in oklab, ${color}, light-dark(#b07a00, #3b2208) 26%)`;

/**
 * The look with no WebGL, and the edges of what opens above the page: a melted
 * shoulder, lit from the top left, a wall in the deeper colour, a close shade.
 */
const slab = (wall: number, side = EDGE) => [
  `inset 0 1px 1px var(--skeu-key-light)`,
  `inset 0 -2px 3px color-mix(in srgb, ${side}, transparent 45%)`,
  `0 ${wall}px 0 ${side}`,
  `0 ${wall + 1}px 2px var(--skeu-cast)`,
  `1px ${wall + 3}px 5px var(--skeu-shade)`,
].join(', ');
const pat = (wall: number) => slab(wall, 'var(--skeu-pat-side)');
/** A thumb in soft butter goes in at once, and the butter eases back. */
const pressed = {
  transform: 'translateY(2px)',
  boxShadow: `inset 0 3px 7px var(--skeu-well-shade), inset 0 -1px 2px var(--skeu-key-light), 0 1px 0 var(--skeu-pat-side), 0 2px 2px var(--skeu-cast), 0 0 0 var(--skeu-shade)`,
  transitionDuration: '60ms',
};
const soft = {
  '--skeu-pat-side': deeper('var(--skeu-face)'),
  boxShadow: pat(3),
  transitionProperty: 'transform, box-shadow, background-color, color, opacity',
  transitionDuration: '460ms, 460ms, 120ms, 120ms, 120ms',
  transitionTimingFunction: 'cubic-bezier(0.2, 0.7, 0.2, 1), ease-out, ease-out, ease-out, ease-out',
};
/**
 * Ink on waxed paper: thin enough that the butter warms it, and laid down a
 * little unevenly. It is a deeper blue than the accent, so that it still reads
 * where it is thinnest.
 */
const PRINT_BLUE = '#123cd0';
const printed = (light: string, dark: string) => `light-dark(color-mix(in srgb, ${light} 92%, transparent), ${dark})`;
const UNEVEN = {
  ':is(*) > span': {maskImage: 'repeating-linear-gradient(104deg, #000 0 7px, light-dark(#000000e6, #000000f7) 15px, light-dark(#000000f2, #000000fa) 21px, #000 31px)'},
};
/** Where the paper is double, it is whiter. */
const DOUBLED = 'light-dark(#ffffff52, #fff7c024)';
/**
 * The wrapper with no WebGL: the paper's two folded ends, whiter where they
 * are double, and a wide soft light on the wax.
 */
const foldedEnds = (cut: string) => [
  `linear-gradient(94deg, ${DOUBLED} 8px, ${cut} 10px, transparent 15px)`,
  `linear-gradient(274deg, ${DOUBLED} 8px, ${cut} 10px, transparent 15px)`,
  'linear-gradient(160deg, light-dark(#ffffff4d, #fff7c01a), transparent 45%, light-dark(#ffffff26, #fff7c00d) 70%, transparent)',
].join(', ');
const WRAPPER = {
  backgroundImage: foldedEnds('var(--skeu-shade)'),
  // Pieces cut from one stick have no ends of their own.
  ':is(.astryx-button-group *)': {backgroundImage: 'none'},
};
/** The rule printed round it, where Butter outlines a button. */
const OUTLINE = {borderWidth: '1.5px', borderStyle: 'solid', borderColor: `light-dark(${ACCENT.join(', ')})`};

/** Scooped out with a warm spoon. */
const SCOOP = 'inset 1px 2px 4px var(--skeu-well-shade), inset -1px -1px 2px var(--skeu-well-rim), 0 1px 0 var(--skeu-glint)';
const scooped = {backgroundColor: 'var(--skeu-well)', boxShadow: SCOOP};
/** Room for the text of a field of one line. */
const FIELD: StyleOverrides = {
  paddingBlock: 'var(--spacing-2)',
  paddingInline: 'var(--spacing-3)',
};

/** The dish a dialog is served on: enamelled steel with a painted rim. */
const DISH = 9;
const LINE = 2.5;
const dish = [
  `inset 0 1px 1px var(--skeu-key-light)`,
  // The slab's own wall, and its shade in the dish.
  `0 3px 0 ${EDGE}`,
  `0 4px 3px 1px var(--skeu-cast)`,
  `0 0 0 ${DISH - 1}px var(--skeu-dish)`,
  `0 0 0 ${DISH}px var(--skeu-dish-shade)`,
  `0 0 0 ${DISH + LINE}px var(--skeu-dish-rim)`,
  `0 2px 0 ${DISH + LINE}px var(--skeu-dish-under)`,
  `0 6px 10px ${DISH}px var(--skeu-cast)`,
  `0 18px 40px ${DISH - 4}px var(--skeu-shade)`,
].join(', ');
const lifted = `${slab(3)}, 0 6px 14px var(--skeu-cast)`;
/** The same slab, for an edge against the side of the window. */
const sideSlab = (x: number, y: number) =>
  `inset 0 1px 1px var(--skeu-key-light), ${x}px ${y}px 0 ${EDGE}, 0 0 22px var(--skeu-cast)`;

const PRESSED_ROW = ':is(:active,[data-astryx-press="on"]):where(:not([aria-disabled="true"]))';
const row = {[PRESSED_ROW]: {...scooped, '--skeu-well': 'var(--color-background-muted)'}};

/** Text on a part with a face of its own, whatever coloured card it is in. */
const OWN_TEXT = {
  '--color-text-primary': `light-dark(${INK}, ${NEUTRAL.dark[90]})`,
  '--color-text-secondary': `light-dark(${QUIET_INK}, ${NEUTRAL.dark[70]})`,
  '--color-text-accent': `light-dark(${ACCENT.join(', ')})`,
};
const withOwnText = (components: ComponentStyleMap): ComponentStyleMap => {
  const out = {...components};
  for (const [part, key] of [
    ['card', 'variant:default'], ['card', 'variant:muted'], ['clickable-card', 'variant:default'], ['selectable-card', 'variant:default'],
    ['text-input', 'base'], ['text-area', 'base'], ['number-input', 'base'], ['date-input', 'base'], ['time-input', 'base'], ['date-range-input', 'base'],
    ['date-time-input-date-segment', 'base'], ['date-time-input-time-segment', 'base'], ['complex-selector', 'variant:input'], ['input-group-text', 'base'],
    ['file-input', 'base'], ['typeahead', 'base'], ['tokenizer', 'base'], ['selector', 'variant:input'], ['multi-selector', 'variant:input'],
    ['selector-popup', 'base'], ['multi-selector-popup', 'base'], ['dropdown-menu', 'base'], ['context-menu', 'base'], ['popover', 'base'],
    ['hover-card', 'base'], ['dialog', 'base'], ['drawer', 'base'], ['bottom-sheet', 'base'], ['avatar', 'base'], ['segmented-control-item', 'selected'],
  ]) out[part] = {...out[part], [key]: {...OWN_TEXT, ...out[part]?.[key]}};
  return out;
};
/** Vivid status faces, with dark ink in both modes. */
const STATUS = {info: '#4d82ff', success: '#7bbf7a', warning: '#dfcf5b', error: '#e56241'};
/** Fields show their status in Butter's brighter stops. */
const FIELD_STATUS = {
  'status:success': {'--color-border-success': 'light-dark(#4a984a, #7bbf7a)', '--color-icon-success': 'light-dark(#4a984a, #7bbf7a)'},
  'status:warning': {'--color-border-warning': 'light-dark(#958500, #dfcf5b)', '--color-icon-warning': 'light-dark(#958500, #dfcf5b)'},
  'status:error': {'--color-border-error': '#e56241', '--color-icon-error': '#e56241'},
};
const field = {base: FIELD, ...FIELD_STATUS};
const DISPLAY = {fontFamily: 'Sarina, "Brush Script MT", "Snell Roundhand", cursive'};

/** Astryx's own Butter, in soft butter, waxed paper and blue enamel. */
export const butterTheme = defineTheme({
  // Astryx's own is called 'butter', and an app may have both.
  name: 'butter-material',
  extends: cardstockTheme,
  indicators: butterIndicators,

  palette: themePalette({accent: BLUE, neutral: '#79786a', danger: '#821b00', recipe: 'astryx-oklch-v2'}),

  typography: {
    scale: {base: 14, ratio: 1.25},
    body: {family: 'Outfit', fallbacks: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'},
    heading: {
      family: 'Outfit',
      fallbacks: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      weights: {3: 'bold', 4: 'bold'},
    },
    code: {family: 'JetBrains Mono', fallbacks: '"SF Mono", Monaco, Consolas, monospace'},
  },
  motion: {fast: 125, medium: 300, slow: 700, ratio: 0.75},

  syntax: defineSyntaxTheme({
    name: 'butter-material',
    tokens: {
      keyword: ['#52237b', '#ddb9f6'],
      string: ['#004a05', '#a8d4a6'],
      comment: [CODE_INK, NEUTRAL.dark[70]],
      number: ['#622e00', '#f2bd81'],
      function: ['#203a6c', '#bdc5eb'],
      type: ['#52237b', '#ddb9f6'],
      variable: [CODE_INK, NEUTRAL.dark[70]],
      operator: [CODE_INK, NEUTRAL.dark[70]],
      constant: ['#622e00', '#f2bd81'],
      tag: ['#6f1400', '#ffb09b'],
      attribute: ['#443c00', '#bcae4e'],
      property: ['#00482d', '#94d3bb'],
      punctuation: [CODE_INK, NEUTRAL.dark[70]],
      background: [NEUTRAL.light[95], NEUTRAL.dark[5]],
    },
  }),

  localTokens: {
    '--skeu-rim-shade': '0%',
    '--skeu-side-shade': '10%',
    '--skeu-tint': '100%',
    '--skeu-glint': ['#ffffffe6', '#fdee8c1a'],
    '--skeu-key-light': ['#ffffffd9', '#fff7c038'],
    '--skeu-shade': ['#5c411a14', '#0a060333'],
    '--skeu-cast': ['#5c411a33', '#0a06036b'],

    '--skeu-ground-texture': 'none',
    '--skeu-sheet-texture': 'none',
    '--skeu-sheet-sheen': 'none',
    '--skeu-sheet-depth': '3px',
    /** Where a slab is thin, light comes through it this colour. */
    '--skeu-sheet-side': [YELLOW, `color-mix(in srgb, ${NEUTRAL.dark[40]} 55%, ${NEUTRAL.dark[20]})`],
    '--skeu-edge': ['#4a473214', '#fdee8c14'],
    '--skeu-score': [NEUTRAL.light[85], '#0a060373'],

    /** Butter outlines its second button and leaves it empty. A wrapped pat has a body. */
    '--skeu-key': [PALE_YELLOW, `color-mix(in srgb, ${YELLOW} 10%, ${NEUTRAL.dark[20]})`],
    '--skeu-key-texture': 'none',
    '--skeu-key-sheen': 'none',
    '--skeu-key-sheen-down': 'none',
    '--skeu-travel': '2px',
    '--skeu-knob': ACCENT,
    '--skeu-knob-scale': '1.15',

    '--skeu-well': [HOLLOW, NEUTRAL.dark[15]],
    '--skeu-well-shade': ['#5c411a47', '#0a06038c'],
    '--skeu-well-rim': ['#fdee8c80', '#fdee8c14'],
    '--skeu-groove': '10px',

    /** Enamelled steel, for the dish under a dialog. */
    '--skeu-dish': ['#f8f7ef', NEUTRAL.dark[15]],
    '--skeu-dish-shade': [NEUTRAL.light[85], NEUTRAL.dark[5]],
    '--skeu-dish-rim': ACCENT,
    '--skeu-dish-under': [DEEP_BLUE, '#a5964a'],
  },

  tokens: {
    // Charts keep Astryx's own colours, as in its Butter.
    ...Object.fromEntries(Object.entries(tokenDefaults).filter(([name]) => name.startsWith('--color-data-'))),
    ...familyTokens,
    '--color-text-green': ['#004a05', '#063c0a'],
    '--color-icon-green': ['#004a05', '#063c0a'],
    '--color-background-gray': '#f0edd4',
    '--color-border-gray': NEUTRAL.light[80],
    '--color-icon-gray': NEUTRAL.light[30],
    '--color-text-gray': NEUTRAL.light[30],

    '--color-accent': ACCENT,
    '--color-accent-muted': [`${BLUE}33`, `${YELLOW}40`],
    '--color-on-accent': ['#ffffff', INK],
    '--color-text-accent': ACCENT,
    '--color-icon-accent': ACCENT,
    '--focus-outline-color': ACCENT,
    '--color-neutral': [`${INK}0f`, `${NEUTRAL.dark[90]}1a`],
    '--color-background-surface': ['#ffffff', NEUTRAL.dark[15]],
    '--color-background-body': [NEUTRAL.light[95], NEUTRAL.dark[10]],
    '--color-background-card': ['#ffffff', NEUTRAL.dark[20]],
    '--color-background-popover': ['#ffffff', NEUTRAL.dark[20]],
    '--color-background-inverted': [INK, NEUTRAL.dark[95]],
    '--color-background-muted': [NEUTRAL.light[90], NEUTRAL.dark[20]],
    '--color-overlay': [`${INK}80`, `${NEUTRAL.dark[10]}cc`],
    '--color-overlay-hover': [`${INK}0d`, `${NEUTRAL.dark[90]}0d`],
    '--color-overlay-pressed': [`${INK}1a`, `${NEUTRAL.dark[90]}1a`],

    '--color-text-primary': [INK, NEUTRAL.dark[90]],
    '--color-text-secondary': [QUIET_INK, NEUTRAL.dark[70]],
    '--color-text-disabled': [NEUTRAL.light[70], NEUTRAL.dark[45]],
    '--color-icon-primary': [INK, NEUTRAL.dark[90]],
    '--color-icon-secondary': [QUIET_INK, NEUTRAL.dark[70]],
    '--color-icon-disabled': [NEUTRAL.light[70], NEUTRAL.dark[45]],
    '--color-on-dark': '#ffffff',
    '--color-on-light': INK,

    '--color-info': [BLUE, '#81a9ff'],
    '--color-info-muted': 'var(--color-background-blue)',
    '--color-text-info': [BLUE, '#81a9ff'],
    '--color-on-info-muted': 'var(--color-text-blue)',
    '--color-success': ['#004a05', '#83bc82'],
    '--color-success-muted': ['#004a0533', '#83bc8240'],
    '--color-on-success': ['#b6e3b4', '#013004'],
    '--color-text-success': ['#004a05', '#a8d4a6'],
    '--color-on-success-muted': ['#004a05', '#a8d4a6'],
    '--color-warning': ['#514700', '#cdbe59'],
    '--color-warning-muted': ['#51470033', '#cdbe5940'],
    '--color-on-warning': [PALE_YELLOW, '#2c2600'],
    '--color-text-warning': ['#443c00', '#eedf75'],
    '--color-on-warning-muted': ['#443c00', '#eedf75'],
    '--color-error': ['#821b00', '#ffc5b5'],
    '--color-error-muted': ['#821b0033', '#ffc5b540'],
    '--color-on-error': ['#ffece7', '#4c0700'],
    '--color-text-error': ['#6f1400', '#ffb09b'],
    '--color-on-error-muted': ['#6f1400', '#ffd9cf'],

    '--color-border': [NEUTRAL.light[85], `${NEUTRAL.dark[90]}1a`],
    '--color-border-emphasized': [NEUTRAL.light[75], NEUTRAL.dark[60]],
    '--color-border-control': [NEUTRAL.light[60], NEUTRAL.dark[55]],
    '--color-skeleton': [NEUTRAL.light[85], NEUTRAL.dark[35]],
    '--color-shadow': [`${INK}1a`, '#0000004d'],
    '--color-tint-hover': ['#000000', '#ffffff'],

    '--text-supporting-size': '0.75rem',
    '--size-element-sm': '32px',
    '--size-element-md': '40px',
    '--size-element-lg': '48px',
    '--radius-inner': '0.375rem',
    '--radius-element': '0.5rem',
    '--radius-container': '0.75rem',
    '--radius-page': '1.5rem',
    '--radius-chat': '28px',

    '--shadow-low': '0 1px 2px var(--skeu-cast), 0 2px 4px var(--skeu-shade)',
    '--shadow-med': '0 1px 2px var(--skeu-cast), 0 4px 10px var(--skeu-cast)',
    '--shadow-high': '0 2px 4px var(--skeu-cast), 0 12px 28px var(--skeu-cast)',
  },

  components: withOwnText({
    ...marks,
    'step-indicator': {base: steps},
    text: {'type:display-1': DISPLAY, 'type:display-2': DISPLAY, 'type:display-3': DISPLAY},
    'top-nav-heading': {base: {color: 'var(--color-accent)', '--color-text-primary': 'var(--color-accent)'}},
    'top-nav-item': {
      base: {color: `light-dark(${BLUE}, ${YELLOW}cc)`},
      selected: {color: `light-dark(${DEEP_BLUE}, ${YELLOW})`, backgroundColor: 'transparent'},
    },

    // ---- Slabs ----------------------------------------------------------------
    card: {
      'variant:muted': {'--skeu-well': TRAY},
      base: {borderRadius: 'var(--radius-container)', padding: 'var(--spacing-4)', borderColor: 'transparent', boxShadow: slab(3)},
      ...Object.fromEntries([...Object.keys(FAMILIES), 'gray'].map(name => [`variant:${name}`, {
        '--skeu-sheet-side': deeper(`var(--color-background-${name})`),
        '--color-text-primary': INK,
        '--color-text-accent': DEEP_BLUE,
        ':is(.astryx-card)': {'--color-text-secondary': QUIET_INK},
      }])),
    },
    section: {base: {padding: 'var(--spacing-4)'}},
    'clickable-card': {base: {borderColor: 'transparent', boxShadow: slab(3)}},
    'selectable-card': {
      base: {borderColor: 'transparent', boxShadow: slab(3)},
      'selected:true': {boxShadow: `inset 0 0 0 3px var(--color-accent), 0 2px 0 ${EDGE}, 0 3px 3px var(--skeu-cast)`, transform: 'none'},
    },
    banner: Object.fromEntries(Object.entries(STATUS).map(([status, face]) => [`status:${status}`, {
      [`--color-${status}-muted`]: face,
      [`--color-on-${status}-muted`]: INK,
      '--skeu-sheet-side': deeper(face),
    }])),

    // ---- What opens above the page ----------------------------------------------
    dialog: {base: {boxShadow: dish, borderColor: 'transparent'}},
    popover: {base: {boxShadow: lifted, ':has(> .astryx-dropdown-menu)': {borderRadius: 'calc(var(--radius-element) + var(--spacing-1))'}}},
    'hover-card': {base: {boxShadow: lifted}},
    'context-menu': {base: {boxShadow: lifted}},
    'dropdown-menu': {'presentation:popover': {boxShadow: 'none', backgroundColor: 'transparent'}},
    'selector-popup': {base: {boxShadow: lifted}},
    'multi-selector-popup': {base: {boxShadow: lifted}},
    'complex-selector-popup': {base: {boxShadow: lifted}},
    'typeahead-popup': {base: {boxShadow: lifted}},
    'dropdown-menu-item': {base: row},
    'selector-option-row': {base: row, selected: {boxShadow: 'none', backgroundColor: 'var(--color-accent-muted)'}},
    'multi-selector-option': {base: row, selected: {boxShadow: 'none'}},
    'typeahead-option': {base: row},
    drawer: {'side:end': {boxShadow: sideSlab(-3, 0)}, 'side:start': {boxShadow: sideSlab(3, 0)}},
    'mobile-nav-drawer': {base: {boxShadow: sideSlab(3, 0)}},
    'bottom-sheet': {base: {boxShadow: sideSlab(0, -3)}},
    'bottom-sheet-handle': {base: {'::before': {height: '5px', ...scooped}}},
    // Dark by day and pale by night, as Butter has them: a glazed crock, then butter.
    tooltip: {
      base: {
        backgroundColor: 'var(--color-background-inverted)',
        color: `light-dark(${NEUTRAL.dark[95]}, ${INK})`,
        boxShadow: 'inset 0 1px 1px light-dark(#ffffff33, #ffffff), 0 2px 0 light-dark(#0c0b05, #e0cf70), 0 4px 8px var(--skeu-cast)',
      },
    },
    toast: {
      base: {boxShadow: 'inset 0 1px 1px light-dark(#ffffff33, #ffffff), 0 3px 0 light-dark(#0c0b05, #e0cf70), 0 6px 14px var(--skeu-cast)'},
      'type:error': {boxShadow: 'inset 0 1px 1px #ffffff40, 0 3px 0 #6b0412, 0 6px 14px var(--skeu-cast)'},
    },

    // ---- Pats in waxed paper ------------------------------------------------------
    button: {
      base: {...soft, ...WRAPPER, ...UNEVEN, paddingInline: 'var(--spacing-4)', [PRESS]: pressed, [OFF]: {boxShadow: pat(2)}},
      'variant:primary': {
        '--skeu-pat-side': 'light-dark(#f2d465, #d9bd55)',
        // Its words are where the wrapper is not printed.
        ':is(*) > span': {maskImage: 'none'},
      },
      'variant:secondary': {...OUTLINE, color: printed(PRINT_BLUE, YELLOW)},
      'variant:ghost': {
        color: `light-dark(${ACCENT.join(', ')})`, boxShadow: 'none', backgroundImage: 'none', ':is(*) > span': {maskImage: 'none'},
        [PRESS]: {boxShadow: SCOOP, transform: 'none'}, [OFF]: {boxShadow: 'none'},
      },
      'variant:destructive': {'--skeu-face': 'light-dark(#ffd9cf, #ffb09b)', color: 'light-dark(#3b0200, #6f1400)'},
    },
    'toggle-button': {
      base: {[OWN]: {...soft, '--skeu-face': 'var(--skeu-key)', backgroundColor: 'var(--skeu-face)', backgroundImage: foldedEnds('var(--skeu-shade)'), color: printed(PRINT_BLUE, YELLOW)}, [OWN + PRESS]: pressed},
      // The dent stays in it.
      'isPressed:true': {
        [OWN]: {'--skeu-face': `light-dark(${YELLOW}, #6b5a3c)`, backgroundColor: 'var(--skeu-face)', color: printed(PRINT_BLUE, YELLOW), ...pressed},
        [`${OWN}:hover`]: {backgroundColor: 'var(--skeu-face)', ...pressed},
      },
    },
    'chat-send-button': {base: {':where(.astryx-chat-composer *)': {borderRadius: '16px'}}},
    'code-block': {base: {'--skeu-well': TRAY}},
    'segmented-control': {base: {'--skeu-well': TRAY}},
    // The knife's handle hangs below the track.
    slider: {base: {paddingBlockEnd: '6px'}},
    'slider-track': {base: {'--skeu-well': `light-dark(${NEUTRAL.light[85]}, #4d3826)`}},
    'slider-thumb': {base: {boxShadow: 'inset 0 1px 1px #ffffff59, inset 0 -2px 3px #0000001f, 0 2px 3px var(--skeu-cast)'}},
    switch: {base: {'--skeu-well': `light-dark(#ebe6bf, #4d3826)`}},
    'switch-thumb': {
      base: {
        '--skeu-face': `light-dark(#ffffff, ${NEUTRAL.dark[90]})`,
        boxShadow: `inset 0 -2px 2px light-dark(${YELLOW}80, #0000001f), 0 1px 2px var(--skeu-cast)`,
      },
      checked: {'--skeu-face': `light-dark(#ffffff, ${NEUTRAL.dark[10]})`},
    },
    'segmented-control-item': {
      selected: {'--skeu-face': `light-dark(#ffffff, color-mix(in srgb, ${NEUTRAL.dark[90]} 14%, ${NEUTRAL.dark[20]}))`, '--skeu-pat-side': EDGE, boxShadow: pat(1.5)},
    },
    'pagination-item': {base: {color: 'var(--color-text-accent)'}, selected: {'--skeu-pat-side': deeper('var(--skeu-face)'), boxShadow: pat(2)}},
    'kbd-key': {base: {'--skeu-face': `light-dark(#ffffff, color-mix(in srgb, ${NEUTRAL.dark[90]} 14%, ${NEUTRAL.dark[20]}))`, '--skeu-pat-side': deeper('var(--skeu-face)'), borderWidth: '0', boxShadow: pat(2)}},
    'calendar-day': {selected: {'--skeu-pat-side': deeper('var(--color-accent)'), boxShadow: pat(1)}},
    'calendar-range': {base: {'--skeu-well': 'color-mix(in srgb, var(--color-accent) light-dark(20%, 25%), var(--color-background-card))', backgroundColor: 'var(--skeu-well)'}},
    'calendar-range-preview': {base: {backgroundColor: 'color-mix(in srgb, var(--color-accent) 12%, var(--color-background-card))'}},

    // ---- Hollows ------------------------------------------------------------------
    'text-input': field,
    'text-area': field,
    'number-input': field,
    'date-input': field,
    'time-input': field,
    selector: field,
    'multi-selector': field,
    'date-range-input': field,
    'date-time-input-date-segment': {base: FIELD},
    'date-time-input-time-segment': {base: FIELD},
    'complex-selector': field,
    // These make room for their own chips.
    'file-input': FIELD_STATUS,
    'input-group': FIELD_STATUS,
    typeahead: FIELD_STATUS,
    tokenizer: FIELD_STATUS,
    'checkbox-indicator': {base: {boxShadow: SCOOP}, checked: {boxShadow: 'inset 0 1px 1px #ffffff4d'}},
    'radio-indicator': {base: {boxShadow: SCOOP}, checked: {boxShadow: 'inset 0 1px 1px #ffffff4d'}},
    'progress-bar-track': {base: {'--skeu-well': `light-dark(${NEUTRAL.light[85]}, ${NEUTRAL.dark[40]})`}},
    'progress-bar-fill': {
      base: {backgroundImage: 'linear-gradient(#ffffff40, transparent 40%)', boxShadow: 'none', borderRadius: '999px'},
      'variant:success': {backgroundColor: 'var(--color-success)'},
      'variant:warning': {backgroundColor: 'var(--color-warning)'},
      'variant:error': {backgroundColor: 'var(--color-error)'},
      'variant:neutral': {backgroundColor: `light-dark(var(--color-text-secondary), ${NEUTRAL.dark[80]})`},
      'variant:disabled': {backgroundColor: `light-dark(var(--color-text-secondary), ${NEUTRAL.dark[80]})`},
    },
    'step-bar': {
      base: {'--skeu-well': `light-dark(${NEUTRAL.light[85]}, #4d3826)`, ...scooped, ':is([data-orientation="horizontal"] *)': {height: '8px'}},
    },

    // ---- Labels ---------------------------------------------------------------------
    badge: {
      base: {height: '30px', paddingBlock: '0', paddingInline: 'var(--spacing-3)', boxShadow: 'inset 0 1px 1px #ffffff80, 0 1px 1px var(--skeu-cast)'},
      'variant:info': {backgroundColor: STATUS.info, color: INK},
      'variant:neutral': {backgroundColor: YELLOW, color: DEEP_BLUE},
      'variant:success': {backgroundColor: STATUS.success, color: INK},
      'variant:warning': {backgroundColor: STATUS.warning, color: INK},
      'variant:error': {backgroundColor: STATUS.error, color: INK},
    },
    token: {
      base: {boxShadow: 'inset 0 1px 1px #ffffff80, 0 1px 1px var(--skeu-cast)'},
      // By day a little pat of butter: a grey film is lost on cream.
      'color:default': {
        backgroundColor: `light-dark(${YELLOW}, var(--color-neutral))`,
        boxShadow: `inset 0 1px 1px light-dark(#ffffffb3, #ffffff1f), 0 1px 0 light-dark(#dcbc4a, #00000059), 0 1px 2px var(--skeu-cast)`,
      },
    },
    'field-status': Object.fromEntries((['error', 'warning', 'success'] as const).flatMap(type =>
      ['attached', 'detached'].map(variant => [`variant:${variant}+type:${type}`, {backgroundColor: STATUS[type], color: INK}]))),
    avatar: {base: {backgroundColor: `light-dark(#faf3cf, color-mix(in srgb, ${NEUTRAL.dark[90]} 12%, ${NEUTRAL.dark[20]}))`, boxShadow: `0 1px 0 ${EDGE}, 0 2px 2px var(--skeu-cast)`}},
    'avatar-group-overflow': {base: {backgroundColor: `light-dark(#faf3cf, color-mix(in srgb, ${NEUTRAL.dark[90]} 12%, ${NEUTRAL.dark[20]}))`, boxShadow: `0 1px 0 ${EDGE}, 0 2px 2px var(--skeu-cast)`}},
    'status-dot': {base: {backgroundImage: 'none', boxShadow: 'inset 0 1px 1px #ffffff66, 0 1px 1px var(--skeu-cast)'}},

    // The chosen tab is only a line of enamel.
    tab: {selected: {backgroundColor: 'transparent', backgroundImage: 'none', boxShadow: 'none', fontWeight: 'var(--font-weight-semibold)'}},
    'tab-list': {base: {backgroundImage: 'linear-gradient(var(--skeu-score), var(--skeu-score))'}},
    'tab-indicator': {base: {height: '3px', borderRadius: '3px', backgroundColor: 'var(--color-accent)', boxShadow: 'inset 0 1px 0 #ffffff40, 0 1px 1px var(--skeu-cast)'}},

    'chat-message-bubble': {
      'variant:filled': {'--skeu-face': `light-dark(#ffffff, ${NEUTRAL.dark[20]})`, backgroundColor: 'var(--skeu-face)', boxShadow: slab(2)},
      'variant:filled+sender:user': {'--skeu-face': 'var(--skeu-key)'},
    },
    'chat-composer': {
      base: {boxShadow: 'none', ':is(*) > [data-astryx-field-frame]': {...scooped}},
    },
  }),

  adaptations: {
    rules: [{when: {pointer: 'coarse', width: {below: 'lg'}}, value: {typography: {scale: {base: 16, ratio: 1.2225}}}}],
  },
});

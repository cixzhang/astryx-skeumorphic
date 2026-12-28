import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {defineSyntaxTheme} from '@astryxdesign/core/theme/syntax';
import {cardstockTheme} from 'astryx-skeuomorphic/themes/cardstock/base';
import {dataColors} from 'astryx-skeuomorphic/themes/cardstock/dataColors';
import {holidayIndicators} from './indicators.js';
import {marks, steps} from './marks.js';

// `extends` replaces a nested state block whole when the key matches, so these
// spell the same state differently and add to the base's block instead.
const PRESS = ':where(*):active:where(:not(:disabled,[aria-disabled="true"]))';
const OWN = ':is(.astryx-button)';

/**
 * The scene paints ribbon, glass and snow. What follows is the same family in
 * plain CSS, for the parts it leaves alone and for browsers without WebGL.
 */
const SATIN_ACROSS =
  'linear-gradient(90deg, #00000040, transparent 12% 24%, #ffffff3d 38%, transparent 58% 86%, #00000038)';
const ROUNDED = 'linear-gradient(#ffffff1f, #ffffff38 28%, transparent 60%, #00000024)';
const GLASS = [
  'radial-gradient(circle at 33% 29%, #fffdf6, #fffdf6 9%, transparent 20%)',
  'radial-gradient(circle at 60% 92%, #ffffff66, transparent 34%)',
  'radial-gradient(circle at 42% 36%, transparent 34%, #00000059 74%, #00000026)',
].join(', ');

/** A thick box: its lit fold, its side, and the shade it throws. */
const boxed = (deep: number) => [
  'inset 0 1px 0 light-dark(#ffffffd9, #ffffff1c)',
  `0 ${deep}px 0 light-dark(#c9c1b3, #0b1712)`,
  `0 ${deep + 1}px 3px light-dark(#26405a5c, #000000a6)`,
  `${deep / 2}px ${deep * 2}px ${deep * 3}px light-dark(#26405a33, #00000073)`,
].join(', ');

/**
 * Pushed all the way in, and let go with a little spring. Words change colour
 * at once: easing them leaves them unread for a moment when the room goes dark.
 */
const firm = {
  fontWeight: 'var(--font-weight-semibold)',
  transitionProperty: 'transform, box-shadow, background-color, opacity',
  transitionDuration: '210ms, 160ms, 160ms, 160ms',
  transitionTimingFunction: 'cubic-bezier(0.3, 1.45, 0.5, 1), ease-out, ease-out, ease-out',
};
const pushed = {transitionDuration: '60ms', transitionTimingFunction: 'cubic-bezier(0.2, 0.7, 0.4, 1)'};

/**
 * A clear lane down the end side of a parcel, for the ribbon that goes round
 * it. The scene reads the lane; without a scene, a flat band fills it.
 */
const LANE = 'clamp(29px, 4vw + 13px, 58px)';
const BAND = `max(14px, ${LANE} * 0.4)`;
const tied = (image: string) => ({
  '--skeu-ribbon-lane': '1',
  paddingInlineEnd: LANE,
  backgroundImage: image,
  backgroundSize: `${BAND} 100%`,
  backgroundPosition: `calc(100% - (${LANE} - ${BAND}) / 2) 0`,
  backgroundRepeat: 'no-repeat',
  backgroundBlendMode: 'normal',
});
const FLAT_BAND = `${SATIN_ACROSS}, linear-gradient(var(--skeu-satin), var(--skeu-satin))`;

/**
 * Coloured cards are one family of deep, quiet papers. An app may tell things
 * apart by them, so no two are alike. Only red is berry.
 */
const PAPERS: Record<string, string> = {
  yellow: '#4c5030', orange: '#5e432a', red: '#6f2a34', pink: '#62434a', purple: '#413f55',
  blue: '#234258', cyan: '#1d5660', teal: '#1c6050', green: '#1f4d38', gray: '#4b5450',
};
const LIGHT_WORDS = '#f4eddf';

/** Small labels are slips of tinted paper: pale by day, deep by night. */
const SLIPS: Record<string, [string, string]> = {
  yellow: ['#efe3bd', '#4a4a28'], orange: ['#f1dcc6', '#4c3f2b'], red: ['#efd3cd', '#523434'],
  pink: ['#f0dbe0', '#4a3a42'], purple: ['#e3dcea', '#3b3f52'], blue: ['#d6e2ec', '#27445a'],
  cyan: ['#d2e7e8', '#1f5058'], teal: ['#d0e6da', '#1f5446'], green: ['#dce8cb', '#2f4c31'],
  gray: ['#e6e3da', '#3c4743'],
};
const INKS: Record<string, [string, string]> = {
  yellow: ['#59430f', '#f3dca4'], orange: ['#6a3a1a', '#f3cdae'], red: ['#74232c', '#f4c4c2'],
  pink: ['#6f2f3c', '#f3c7cb'], purple: ['#483a63', '#ddd2ee'], blue: ['#234a63', '#c4dcea'],
  cyan: ['#1d4f57', '#bfe0e4'], teal: ['#1b4f44', '#bce2d5'], green: ['#26502f', '#c7e4c6'],
};
const FLOATING = [
  'hover-card', 'context-menu', 'selector-popup',
  'multi-selector-popup', 'complex-selector-popup', 'typeahead-popup',
];

/** What opens above the page is a thinner box: its lit fold, its side, and the shade it throws. */
const FOLD = 'light-dark(#ffffffd9, #ffffff24)';
const SIDE = 'light-dark(#cfc6b6, #14291f)';
const raised = (deep: number) => [
  `inset 0 1px 0 ${FOLD}`,
  `0 ${deep}px 0 ${SIDE}`,
  `0 ${deep + 1}px 4px light-dark(#26405a5c, #00000099)`,
  `4px ${deep + 10}px 24px light-dark(#26405a38, #00000080)`,
].join(', ');

const rim = (way: string) => [
  `calc(1px * ${way}) 0 0 light-dark(#26352d26, #00000066)`,
  `calc(6px * ${way}) 0 0 light-dark(#cfc6b6, #16301f)`,
  'var(--shadow-high)',
].join(', ');
const GIFT = ':not(.astryx-alert-dialog, [data-variant="fullscreen"], :has(.astryx-command-palette-list))';
/** How thick a dialog's box is. Its side is kept inside it, so the ribbon can go down over it. */
const DIALOG_SIDE = 6;
const SCRIM = 'light-dark(#2c40524d, #060b09a6)';

/** A row gives under the finger, like paper over a box. */
const ROWS = [
  'dropdown-menu-item', 'selector-option-row', 'multi-selector-option', 'typeahead-option',
  'command-palette-item', 'date-range-input-preset', 'date-time-input-time-option', 'nav-heading-menu-item', 'tab-menu-item',
];
const row = {
  ':active:not([aria-disabled="true"], [data-disabled])': {
    backgroundColor: 'light-dark(#e6dccb, #1a3529)',
    boxShadow: 'inset 0 2px 4px var(--skeu-well-shade), inset 0 0 0 1px var(--skeu-well-rim), 0 1px 0 var(--skeu-glint)',
  },
};

/** A tag too small for an eyelet: only the hole. */
const CHIP = {
  borderRadius: '2px', borderColor: 'transparent', boxShadow: 'none', paddingInlineStart: '15px',
  backgroundImage: 'radial-gradient(circle, #00000059 2px, transparent 2.6px)',
  backgroundSize: '16px 100%', backgroundPosition: '0 0', backgroundRepeat: 'no-repeat',
  ':dir(rtl)': {backgroundPosition: '100% 0'},
};

/** A gift tag: a hole near one end with a brass eyelet round it. */
const TAG = {
  backgroundImage: 'radial-gradient(circle, light-dark(#0f271d, #29281f) 3.6px, light-dark(#d9bd85, #b58d45) 4px 5.4px, #00000040 5.9px, transparent 6.8px)',
  backgroundSize: '40px 100%',
  backgroundPosition: '0 0',
  backgroundRepeat: 'no-repeat',
  ':dir(rtl)': {backgroundPosition: '100% 0'},
};

/** Gold leaf, in the colours the scene mirrors in it, over the 760 pixels in which they repeat. */
const GILT = `linear-gradient(90deg, ${[
  ['#a68848', '#c9af78', 0], ['#957638', '#c5ae7c', 10], ['#b6985a', '#e1c690', 20], ['#ecd8a0', '#fff0c9', 28], ['#f0dfad', '#fff6dc', 32],
  ['#b99b5c', '#e6cb93', 41], ['#957638', '#c5ae7c', 52], ['#dcc386', '#f8e0a8', 62], ['#957638', '#c5ae7c', 70], ['#957638', '#c5ae7c', 82], ['#b99b5c', '#e1c690', 93], ['#a68848', '#c9af78', 100],
].map(([day, night, at]) => `light-dark(${day}, ${night}) ${at}%`).join(', ')})`;

/**
 * Gifts in matte paper, on a pale morning or by lamplight. Evergreen leads and
 * gold follows. Berry is kept for one satin ribbon on a page, and for warnings.
 */
export const holidayTheme = defineTheme({
  name: 'holiday',
  extends: cardstockTheme,
  indicators: holidayIndicators,

  palette: themePalette({
    accent: '#1f4d3a',
    neutral: '#6d7570',
    danger: '#8f2a35',
    recipe: 'astryx-oklch-v2',
  }),

  typography: {
    scale: {base: 15, ratio: 1.23},
    body: {family: 'Figtree', fallbacks: 'system-ui, -apple-system, "Segoe UI", sans-serif'},
    heading: {family: 'Playfair Display', fallbacks: '"Didot", Georgia, serif', weight: 'semibold'},
  },
  motion: {fast: 120, medium: 280, slow: 700, ratio: 0.75},

  // Four inks for code, on a well. The rest is in the theme's text colours.
  syntax: defineSyntaxTheme({
    name: 'holiday',
    tokens: {
      keyword: ['#862830', '#f0a39c'],
      tag: ['#862830', '#f0a39c'],
      string: ['#1f4d3a', '#a9d6ba'],
      number: ['#694809', '#e2c07c'],
      constant: ['#694809', '#e2c07c'],
      function: ['#2c4a66', '#a9c9e2'],
      type: ['#2c4a66', '#a9c9e2'],
      attribute: ['#2c4a66', '#a9c9e2'],
      variable: 'var(--color-text-primary)',
      property: 'var(--color-text-primary)',
      operator: 'var(--color-text-secondary)',
      punctuation: 'var(--color-text-secondary)',
      comment: 'var(--color-text-secondary)',
      background: 'var(--skeu-well)',
    },
  }),

  localTokens: {
    '--skeu-satin': ['#8d2532', '#7d232e'],
    // What fills a track, and marks where one is.
    '--skeu-fill': ['#1f4d3a', '#55826b'],

    '--skeu-glint': ['#ffffffb3', '#ffffff17'],
    '--skeu-key-light': ['#ffffff8c', '#ffffff33'],
    '--skeu-shade': ['#1f33471f', '#00000059'],
    '--skeu-cast': ['#26405a40', '#00000080'],
    '--skeu-side-shade': '26%',
    '--skeu-rim-shade': '8%',
    '--skeu-tint': '12%',
    '--skeu-ground-texture': 'none',
    '--skeu-sheet-depth': '6px',
    '--skeu-sheet-side': ['#c9c1b3', '#0b1712'],
    '--skeu-edge': ['#3a3a321a', '#0000004d'],
    '--skeu-score': ['#3a3a3226', '#0000008c'],

    '--skeu-key': ['#efe5d3', '#355a49'],
    '--skeu-key-texture': 'none',
    '--skeu-key-sheen': 'none',
    '--skeu-key-sheen-down': 'linear-gradient(rgb(0 0 0 / 0.16), rgb(0 0 0 / 0.04))',
    '--skeu-travel': '4px',
    // Gold leaf as the scene draws it. The scene also says where its light is.
    '--skeu-gilt': GILT,
    // Gilded glass.
    '--skeu-knob': ['#d9b46c', '#d6ab5c'],
    '--skeu-knob-scale': '1.3',

    '--skeu-well': ['#e8dfd0', '#11231b'],
    '--skeu-well-shade': ['#3a32264d', '#000000a6'],
    '--skeu-well-rim': ['#3a32261f', '#00000059'],
    '--skeu-groove': '12px',
  },

  tokens: {
    ...dataColors(0.13, 0, {blue: [256, 0.075, 0.4, 0.66], orange: [76, 0.11, 0.64, 0.84]}),
    '--color-text-success': ['#1f6545', '#8fcaa4'],
    '--color-icon-primary': 'var(--color-text-primary)',
    '--color-text-warning': ['#76530f', '#ecd09a'],
    '--color-icon-warning': ['#a06f12', '#e6bd68'],
    '--color-success': ['#28704f', '#28704f'],
    '--color-warning': ['#cfa04a', '#cfa04a'],
    '--color-background-body': ['#e6e9ec', '#0f1a17'],
    '--color-background-surface': ['#f7f1e6', '#1f3d30'],
    '--color-background-card': ['#f7f1e6', '#1f3d30'],
    '--color-background-popover': ['#fbf7ef', '#264838'],
    '--color-background-muted': ['#d6dce1', '#0c1613'],
    '--color-background-inverted': ['#1f4d3a', '#e9dfcb'],
    '--color-text-primary': ['#22302a', '#f4eddf'],
    '--color-text-secondary': ['#4d5a55', '#c3cec4'],
    '--color-text-disabled': ['#8f938c', '#6f8a7c'],
    '--color-accent': ['#1f4d3a', '#cfa860'],
    '--color-on-accent': ['#fbf6ea', '#241a06'],
    '--color-text-accent': ['#1f4d3a', '#ecd09a'],
    '--color-accent-muted': ['#dde3d8', '#35513f'],
    '--color-icon-accent': ['#1f4d3a', '#e3c386'],
    '--color-icon-secondary': ['#5d6a64', '#a9b8ad'],
    '--focus-outline-color': ['#1f4d3a', '#e3c386'],
    '--color-error': ['#8f2a35', '#a33a44'],
    '--color-on-error': ['#fff5ee', '#fff5ee'],
    '--color-warning-muted': ['#efe4c6', '#4a4023'],
    '--color-on-warning-muted': ['#523d0c', '#f5dea6'],
    ...Object.fromEntries(Object.entries(SLIPS).map(([hue, pair]) => [`--color-background-${hue}`, pair])),
    ...Object.fromEntries(Object.entries(INKS).map(([hue, pair]) => [`--color-text-${hue}`, pair])),
    '--color-border': ['#3a3a321f', '#00000047'],
    // Berry, brass and evergreen, on paper dyed with a little of each.
    '--color-error-muted': ['#f0dcd8', '#4f2b2e'],
    '--color-on-error-muted': ['#7d2430', '#f3c6bf'],
    '--color-success-muted': ['#dbe5d8', '#2c4d3b'],
    '--color-on-success-muted': ['#1f5a3f', '#b5dcc0'],
    '--color-border-error': ['#a8434d', '#d0787c'],
    '--color-border-warning': ['#a37a2c', '#cfa04a'],
    '--color-border-success': ['#3f7d60', '#6fae8a'],
    '--color-border-control': ['#c9bfac', '#3d5c4c'],
    '--color-border-emphasized': ['#c9bfac', '#4a6a59'],

    '--radius-inner': '5px',
    '--radius-element': '8px',
    '--radius-container': '11px',
    '--radius-chat': '14px',

    '--shadow-low': '0 1px 2px light-dark(#26405a40, #00000073), 2px 4px 8px light-dark(#26405a26, #0000004d)',
    '--shadow-med': '0 2px 3px light-dark(#26405a40, #00000073), 4px 10px 20px light-dark(#26405a33, #00000073)',
    '--shadow-high': '0 3px 5px light-dark(#26405a40, #00000080), 10px 26px 54px light-dark(#26405a4d, #000000a6)',
  },

  components: {
    ...marks,
    'step-indicator': {base: steps},
    heading: {
      base: {letterSpacing: '0.002em'},
      'level:1': {fontWeight: '600'},
    },

    card: {
      base: {padding: 'clamp(16px, 1vw + 12px, 20px)', boxShadow: boxed(6)},
      // The first parcel in a group is the one that is tied.
      'variant:default': {
        ':is(.astryx-grid > :first-child)': tied(FLAT_BAND),
      },
      ...Object.fromEntries(Object.entries(PAPERS).map(([name, paper]) => [`variant:${name}`, {
        ':is(.astryx-card)': {
          // Stamped with gold foil, where the scene draws it.
          '--skeu-foil': '1',
          backgroundColor: paper,
          color: LIGHT_WORDS,
          '--color-text-primary': LIGHT_WORDS,
          '--color-text-secondary': '#ece3d2',
        },
      }])),
      'variant:muted': {'--skeu-well': 'var(--color-background-muted)', boxShadow: 'inset 1px 3px 7px var(--skeu-well-shade), 0 1px 0 var(--skeu-glint)'},
      'variant:transparent': {boxShadow: 'none'},
    },
    // Choosing one presses a gold line into it. The scene draws that in foil.
    'selectable-card': {
      base: {':is(.astryx-card)': {'--skeu-foil': '1'}, boxShadow: boxed(6)},
      'selected:true': {boxShadow: `inset 0 0 0 2px light-dark(#a37b35, #cfa860), ${boxed(6)}`, transform: 'none'},
    },
    // The one layer that is tied. A warning and a search box are not gifts.
    dialog: {
      base: {
        borderColor: 'transparent',
        boxShadow: raised(6),
        '--skeu-band-at': `calc(100% - (${LANE} - ${BAND}) / 2)`,
        ':dir(rtl)': {'--skeu-band-at': `calc((${LANE} - ${BAND}) / 2)`},
        '::backdrop': {backgroundColor: SCRIM},
        // The lane and the side are kept by what is inside, and not by padding: a dialog's
        // header reaches out over that, and would put its close button on the ribbon.
        [`${GIFT} > *`]: {marginInlineEnd: LANE, marginBlockEnd: `${DIALOG_SIDE}px`},
        [GIFT]: {
          // The scene ties its own ribbon here. This flat one is for when it does not run.
          '--skeu-dialog-lane': '1',
          '--skeu-dialog-side': String(DIALOG_SIDE),
          // The lit fold along the top, then the ribbon, shaded where it turns under.
          backgroundImage: `linear-gradient(${FOLD}, ${FOLD}), linear-gradient(transparent calc(100% - 4px), #0000004d), ${FLAT_BAND}`,
          backgroundSize: `100% 1px, ${BAND} 100%, ${BAND} 100%, ${BAND} 100%`,
          backgroundPosition: '0 0, var(--skeu-band-at) 0, var(--skeu-band-at) 0, var(--skeu-band-at) 0',
          backgroundRepeat: 'no-repeat',
          backgroundBlendMode: 'normal',
          boxShadow: [
            `inset 0 -${DIALOG_SIDE}px 0 ${SIDE}`,
            '0 1px 4px light-dark(#26405a5c, #00000099)',
            '4px 10px 24px light-dark(#26405a38, #00000080)',
          ].join(', '),
        },
      },
    },
    ...Object.fromEntries(FLOATING.map(name => [name, {base: {borderColor: 'transparent', boxShadow: raised(3)}}])),
    // The popover round a menu is its box, so the menu itself has no edge, and
    // the corners are the rows' plus the gap between.
    popover: {base: {
      borderColor: 'transparent', boxShadow: raised(3),
      ':has(> .astryx-dropdown-menu, > * > .astryx-dropdown-menu)': {borderRadius: 'calc(var(--radius-element) + var(--spacing-1))'},
    }},
    'dropdown-menu': {base: {borderColor: 'transparent'}, 'presentation:popover': {boxShadow: 'none', backgroundImage: 'none'}},
    ...Object.fromEntries(ROWS.map(name => [name, {base: row}])),
    // The rim of a lid, down the side that faces the page or along the top.
    drawer: {
      base: {
        '--skeu-way': '1',
        ':dir(rtl)': {'--skeu-way': '-1'},
        '::backdrop': {backgroundColor: SCRIM},
      },
      'side:end': {boxShadow: rim('calc(-1 * var(--skeu-way))')},
      'side:start': {boxShadow: rim('var(--skeu-way)')},
    },
    'bottom-sheet': {base: {boxShadow: '0 -1px 0 light-dark(#26352d40, #00000080), 0 -5px 0 light-dark(#fffaf0, #2f5a48), 0 -6px 0 light-dark(#26352d26, #00000066), var(--shadow-high)'}},
    // A small tag, as long as its words.
    'field-status': {
      base: {
        ...TAG,
        '--skeu-eyelet': '15',
        backgroundImage: 'radial-gradient(circle, light-dark(#0f271d, #29281f) 2.2px, light-dark(#d9bd85, #b58d45) 2.6px 4px, #00000040 4.4px, transparent 5px)',
        backgroundSize: '30px 100%',
        width: 'fit-content', maxWidth: '100%', boxSizing: 'border-box', marginBlockStart: '6px',
        paddingBlock: '5px', paddingInline: '30px 14px', borderRadius: '2px',
      },
      ...Object.fromEntries(['error', 'warning', 'success'].flatMap(type => ['attached', 'detached'].map(variant => [
        `variant:${variant}+type:${type}`, {backgroundColor: `var(--color-${type}-muted)`, color: `var(--color-on-${type}-muted)`, boxShadow: 'var(--shadow-low)'},
      ]))),
    },
    toast: {
      base: {
        ...TAG,
        '--skeu-eyelet': '20',
        backgroundColor: 'light-dark(#1f4d3a, #c9c4b4)',
        paddingInlineStart: '40px',
        boxShadow: 'inset 0 1px 0 light-dark(#ffffff26, #ffffff99), 0 3px 0 light-dark(#12301f, #a99c82), var(--shadow-high)',
      },
      'type:error': {
        backgroundColor: 'light-dark(#8f2a35, #96343e)',
        boxShadow: 'inset 0 1px 0 #ffffff26, 0 3px 0 light-dark(#5c1821, #531a21), var(--shadow-high)',
      },
    },
    tooltip: {base: {
      color: 'light-dark(#fbf6ea, #22302a)',
      boxShadow: 'inset 0 1px 0 light-dark(#ffffff26, #ffffff99), 0 2px 0 light-dark(#12301f, #a99c82), var(--shadow-med)',
    }},

    button: {base: {...firm, [PRESS]: pushed}},
    'toggle-button': {
      base: {[OWN]: firm, [OWN + PRESS]: pushed},
      // Latched: it stays pushed in.
      'isPressed:true': {
        [OWN]: {'--skeu-face': 'var(--color-accent)', backgroundColor: 'var(--skeu-face)', color: 'var(--color-on-accent)'},
        [`${OWN}:hover`]: {'--skeu-face': 'var(--color-accent)', backgroundColor: 'var(--skeu-face)'},
      },
    },

    'segmented-control-item': {base: {transitionProperty: 'background-color, box-shadow'}},
    'calendar-day': {base: {transitionProperty: 'background-color'}},

    'slider-thumb': {base: {backgroundImage: GLASS, backgroundBlendMode: 'normal'}},
    'switch-thumb': {base: {backgroundImage: GLASS, backgroundBlendMode: 'normal'}},
    switch: {checked: {backgroundColor: 'var(--skeu-fill)', backgroundImage: ROUNDED}},
    'progress-bar-fill': {
      base: {backgroundColor: 'var(--skeu-fill)', backgroundImage: ROUNDED, boxShadow: 'none'},
      'variant:warning': {backgroundColor: 'light-dark(#8a6a24, #b48b42)'},
      'variant:error': {backgroundColor: 'light-dark(#8d2532, #b04450)'},
    },
    // In the scene a chosen radio is a bauble sitting in its socket.
    'radio-indicator-dot': {base: {':is([data-_skeu-lit] > *)': {visibility: 'hidden'}}},

    'tab-list': {base: {backgroundImage: 'linear-gradient(var(--skeu-score), var(--skeu-score)), linear-gradient(var(--skeu-glint), var(--skeu-glint))', backgroundPosition: '0 calc(100% - 1px), 0 100%'}},
    tab: {base: {transitionProperty: 'none'}, selected: {backgroundColor: 'transparent', backgroundImage: 'none', boxShadow: 'none'}},
    'tab-indicator': {
      base: {
        height: '3px',
        borderRadius: '2px',
        backgroundColor: 'var(--skeu-fill)',
      },
    },

    // Small tags too, of plain card. Without the scene they are flat, with no edge of their own.
    badge: {base: CHIP},
    token: {
      base: CHIP,
      'color:default': {backgroundColor: 'var(--color-background-gray)'},
    },
    'status-dot': {
      base: {backgroundImage: 'radial-gradient(circle at 34% 30%, #ffffffb3, transparent 42%)', boxShadow: '0 1px 1.5px var(--skeu-cast)'},
      'variant:error': {backgroundColor: 'light-dark(#a02b38, #d9616a)'},
    },
    // Paper discs with a thin brass rim.
    ...Object.fromEntries(['avatar-fallback', 'avatar-group-overflow'].map(name => [name, {
      base: {
        borderRadius: name === 'avatar-fallback' ? 'inherit' : '50%',
        backgroundClip: 'padding-box',
        backgroundColor: 'light-dark(#f3ead9, #2d5041)',
        backgroundImage: 'none',
        color: 'light-dark(#3c4a43, #f0e6d2)',
        position: 'relative',
        boxShadow: 'inset 0 0 0 2px #00000014',
        '::after': {
          content: '""', position: 'absolute', inset: '0', padding: '1.5px', borderRadius: 'inherit', pointerEvents: 'none',
          background: 'var(--skeu-gilt) var(--skeu-foil-at, 0px) 0 / 760px 100% repeat-x',
          mask: 'linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)',
        },
      },
    }])),

    // Notes on the same paper: ivory for them, a little sage for you.
    'chat-message-bubble': {
      'variant:filled': {
        backgroundColor: 'light-dark(#fbf7ef, #223f33)',
        backgroundImage: 'none',
        boxShadow: 'inset 0 1px 0 var(--skeu-glint), var(--shadow-low)',
      },
      'variant:filled+sender:user': {
        backgroundColor: 'light-dark(#d5e0d3, #33594a)',
      },
    },
    // Its edge is the dent, so the dashes move in, like a stitched line.
    'file-input': {'mode:dropzone': {borderColor: 'transparent', outline: '1px dashed light-dark(#8f9aa3, #4a6357)', outlineOffset: '-8px'}},
    'chat-composer': {base: {boxShadow: 'inset 0 1px 0 var(--skeu-glint), var(--shadow-low)'}},

    'step-bar': {
      base: {
        height: '8px',
        marginBlockEnd: '4px',
        borderRadius: '999px',
        backgroundColor: 'light-dark(#ccd5dc, #0a1411)',
        boxShadow: 'inset 0 1px 3px var(--skeu-well-shade), 0 1px 0 var(--skeu-glint)',
        '::before': {backgroundColor: 'var(--skeu-fill)', backgroundImage: ROUNDED},
      },
    },
    'calendar-range': {
      base: {backgroundColor: 'light-dark(#dbe3d6, #35513f)', backgroundImage: 'none'},
    },
  },
});

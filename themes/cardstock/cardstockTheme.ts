import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {defineSyntaxTheme} from '@astryxdesign/core/theme/syntax';
import {physicalComponents} from './physics';
import {dataColors} from './dataColors';
import {cardstockIndicators} from './indicators.js';
import {marks, steps} from './marks.js';

/**
 * `--skeu-tint` is how much dye the card takes.
 *
 * Core's tints are see-through, so a tinted card would show the page's colour
 * and grain through its face. These are the same tints mixed into the card.
 */
const tint = (light: string, dark = `color-mix(in srgb, ${light} 45%, black)`): [string, string] => [
  `color-mix(in srgb, ${light} var(--skeu-tint), var(--color-background-card))`,
  `color-mix(in srgb, ${dark} var(--skeu-tint), var(--color-background-card))`,
];

/**
 * One paper for the page, the cards, the buttons and whatever shows through a
 * cut-out. Depth is all in the cut edges and the shade they throw.
 *
 * In the dark that shade is lost, so there a sheet lying higher is lighter too:
 * the page, then a card, then a button.
 */
const PAPER: [light: string, dark: string] = ['#fcfbf9', '#2e2d2d'];
const SHEET: typeof PAPER = [PAPER[0], '#3c3b3b'];
const KEY: typeof PAPER = [PAPER[0], '#4a4949'];

/**
 * Smooth sheets of cut paper, like the pages of a photo album.
 *
 * This is also the base the other themes extend: it holds the shared physics,
 * and `localTokens` is the full list of what a material can change.
 */
export const cardstockTheme = defineTheme({
  name: 'cardstock',
  indicators: cardstockIndicators,

  palette: themePalette({
    accent: '#6b6158',
    neutral: '#79726a',
    danger: '#b3261e',
    recipe: 'astryx-oklch-v2',
  }),

  typography: {
    scale: {base: 15, ratio: 1.2},
    body: {
      family: 'Work Sans',
      fallbacks: 'system-ui, -apple-system, "Segoe UI", sans-serif',
    },
    heading: {
      family: 'Lora',
      fallbacks: 'Georgia, "Iowan Old Style", serif',
      weight: 'semibold',
    },
  },
  motion: {fast: 110, medium: 280, slow: 700, ratio: 0.75},

  // Four inks for code, on a well. The rest is in the theme's text colours.
  syntax: defineSyntaxTheme({
    name: 'cardstock',
    tokens: {
      keyword: ['#6b4433', '#e0b8a2'],
      tag: ['#6b4433', '#e0b8a2'],
      string: ['#46573d', '#b7cba6'],
      number: ['#6f4c10', '#dcc08a'],
      constant: ['#6f4c10', '#dcc08a'],
      function: ['#3d536c', '#a9c0da'],
      type: ['#3d536c', '#a9c0da'],
      attribute: ['#3d536c', '#a9c0da'],
      variable: 'var(--color-text-primary)',
      property: 'var(--color-text-primary)',
      operator: 'var(--color-text-secondary)',
      punctuation: 'var(--color-text-secondary)',
      comment: 'var(--color-text-secondary)',
      background: 'var(--skeu-well)',
    },
  }),

  localTokens: {
    // Lamp: the light a top edge catches, and the three depths of shade.
    '--skeu-glint': ['#ffffffd9', '#ffffff1f'],
    '--skeu-key-light': ['#ffffff8c', '#ffffff4d'],
    '--skeu-shade': ['#00000026', '#00000066'],
    '--skeu-cast': ['#3b393724', '#00000066'],
    '--skeu-side-shade': '9%',
    '--skeu-rim-shade': '2%',

    // Ground and sheets.
    '--skeu-ground-texture': 'none',
    '--skeu-ground-size': 'auto',
    // What a part stands on. The page, until a sheet says otherwise.
    '--skeu-surface': 'var(--color-background-body)',
    '--skeu-surface-texture': 'var(--skeu-ground-texture)',
    '--skeu-sheet-texture': 'none',
    '--skeu-sheet-sheen': 'none',
    '--skeu-sheet-depth': '1px',
    '--skeu-sheet-side': ['#e4e2de', '#1f1f1f'],
    // What opens above the page is heavier board.
    '--skeu-layer-depth': '2px',
    '--skeu-mount': ['#f3f1ed', '#4a4847'],
    '--skeu-mount-cut': ['#3b39371f', '#00000059'],
    '--skeu-tint': '9%',
    '--skeu-edge': ['#3b393717', '#00000040'],
    '--skeu-score': ['#3b39371f', '#00000073'],

    // Keys and knobs.
    '--skeu-key': KEY,
    '--skeu-key-texture': 'none',
    '--skeu-key-sheen': 'none',
    '--skeu-key-sheen-down': 'linear-gradient(rgb(0 0 0 / 0.14), rgb(0 0 0 / 0.04))',
    '--skeu-travel': '2px',
    '--skeu-knob': PAPER,
    '--skeu-knob-scale': '1.1',

    // Wells and grooves.
    '--skeu-well': PAPER,
    '--skeu-well-shade': ['#3b39373d', '#00000099'],
    '--skeu-well-rim': ['#3b39371a', '#00000040'],
    '--skeu-groove': '10px',
  },

  tokens: {
    ...dataColors(0.105, 0, {blue: [272, 0.05, 0.47, 0.64], orange: [66, 0.085, 0.66, 0.84]}),
    '--color-text-success': ['#4a6b4c', '#a9c4a4'],
    '--color-icon-primary': 'var(--color-text-primary)',
    '--color-text-warning': ['#695934', '#d9c69a'],
    // Brighter than the words: a sign needs less contrast than text.
    '--color-icon-warning': ['#b8780f', '#e3bd6c'],
    '--color-text-error': ['#8f3d35', '#ecbcb2'],
    '--color-border-error': ['#a5453b', '#e09a8e'],
    '--color-success': ['#4f7451', '#4f7451'],
    '--color-warning': ['#cdb172', '#cbb074'],
    '--color-error': ['#a5453b', '#e09a8e'],
    '--color-background-body': PAPER,
    '--color-background-surface': PAPER,
    '--color-background-card': SHEET,
    '--color-background-popover': SHEET,
    // Toasts and tooltips are paper like the rest, not its opposite.
    '--color-background-inverted': SHEET,
    '--color-background-muted': PAPER,
    '--color-text-primary': ['#3a3836', '#eeedec'],
    '--color-text-secondary': ['#62605d', '#c1bfbe'],
    '--color-accent': ['#66635f', '#cecccb'],
    '--color-on-accent': ['#ffffff', '#282727'],
    '--color-text-accent': ['#55524f', '#dcdad9'],
    '--color-text-disabled': ['#918e8b', '#716f6e'],
    '--color-icon-disabled': ['#918e8b', '#716f6e'],
    '--color-icon-secondary': ['#696663', '#a3a09f'],
    '--color-icon-accent': ['#5a5754', '#c6c4c3'],
    '--color-border-emphasized': ['#d7d5d2', '#565453'],
    '--color-skeleton': ['#e2e0dd', '#454443'],
    '--color-accent-muted': ['#e9e7e4', '#454443'],
    '--focus-outline-color': ['#66635f', '#ababab'],
    // Darker than the palette's, to hold 4.5:1 over grain and sheen.
    '--color-error-muted': ['#efdcd7', '#5e4642'],
    '--color-on-error-muted': ['#7d352d', '#f3cbc2'],
    '--color-warning-muted': ['#f1e8d0', '#544a36'],
    '--color-success-muted': ['#dfe8dc', '#42503f'],
    '--color-on-success-muted': ['#3a5a3d', '#c3dabd'],
    '--color-on-warning-muted': ['#51472a', '#e3d3a8'],
    '--color-text-yellow': ['#543c00', '#ffe08a'],
    '--color-text-orange': ['#6b2203', '#ffd0a3'],
    '--color-text-purple': ['#3e0697', '#d3d1ff'],
    '--color-text-teal': ['#083943', '#7ff0e4'],
    '--color-text-green': ['#09441f', '#c2fab2'],
    '--color-background-blue': tint('#0171e3'),
    '--color-background-cyan': tint('#03a7d7'),
    '--color-background-gray': tint('#0a1317', '#666a72'),
    '--color-background-green': tint('#24bb5e'),
    '--color-background-orange': tint('#f27902'),
    '--color-background-pink': tint('#e638b3'),
    '--color-background-purple': tint('#7952ff'),
    '--color-background-red': tint('#e3193b'),
    '--color-background-teal': tint('#0db7af'),
    '--color-background-yellow': tint('#e2a400'),
    '--color-border': ['#3b393717', '#00000033'],
    '--color-border-control': ['#e9e7e4', '#3d3c3c'],

    '--radius-inner': '8px',
    '--radius-element': '12px',
    '--radius-container': '20px',

    '--shadow-low':
      '0 0 1px light-dark(#2b292814, #00000040), 0.5px 1px 1.3px light-dark(#2b29282e, #00000073), 0.7px 1.5px 3px light-dark(#2b292814, #0000004d)',
    '--shadow-med':
      '0 0 1px light-dark(#2b292824, #00000059), 0.7px 1.5px 2px light-dark(#2b292833, #00000073), 1px 3px 7px light-dark(#2b292817, #0000004d)',
    '--shadow-high':
      '0 0 1px light-dark(#2b292829, #00000066), 1px 2px 3px light-dark(#2b292833, #00000080), 2px 6px 16px light-dark(#2b29281f, #00000066)',
  },

  components: {
    ...marks,
    'step-indicator': {base: steps},
    ...physicalComponents,
    // Mounted on a backing sheet, as a photo is in an album.
    dialog: {
      base: {
        ...physicalComponents.dialog.base,
        backgroundColor: 'var(--color-background-card)',
        boxShadow: [
          '0 0 0 0.5px var(--skeu-mount-cut)',
          '0.5px 1.5px 2px var(--skeu-cast)',
          '0 0 0 7px var(--skeu-mount)',
          '0 2px 0 7px var(--skeu-sheet-side)',
          '0 4px 14px 7px var(--skeu-cast)',
        ].join(', '),
      },
    },
    // A message is only words. Some themes give it a face again, and
    // Cardstock's look a strip of tape.
    'field-status': Object.fromEntries((['attached', 'detached'] as const).flatMap(variant => [
      [`variant:${variant}`, {backgroundColor: 'transparent', boxShadow: 'none'}],
      ...['error', 'warning', 'success'].map(type => [`variant:${variant}+type:${type}`, {color: `var(--color-text-${type})`}]),
    ])),
    tooltip: {base: {...physicalComponents.tooltip.base, color: 'var(--color-text-primary)'}},
  },

  adaptations: {
    rules: [
      {
        // Texture and soft shade are the first things to go when a reader
        // asks for contrast; the shape cues stay.
        when: {contrast: 'more'},
        value: {
          localTokens: {
            '--skeu-ground-texture': 'none',
            '--skeu-sheet-texture': 'none',
            '--skeu-key-texture': 'none',
            '--skeu-edge': ['#1c2430', '#f1efe9'],
            '--skeu-well-rim': ['#1c2430', '#f1efe9'],
          },
          tokens: {
            '--color-border': ['#1c2430', '#f1efe9'],
            '--color-border-control': ['#1c2430', '#f1efe9'],
          },
        },
      },
    ],
  },
});

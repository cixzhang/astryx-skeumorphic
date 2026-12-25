import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {physicalComponents} from './physics';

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
 */
const PAPER: [light: string, dark: string] = ['#fcfbf9', '#342c27'];

/**
 * Smooth sheets of cut paper, like the pages of a photo album.
 *
 * This is also the base the other themes extend: it holds the shared physics,
 * and `localTokens` is the full list of what a material can change.
 */
export const cardstockTheme = defineTheme({
  name: 'cardstock',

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

  localTokens: {
    // Lamp: the light a top edge catches, and the three depths of shade.
    '--skeu-light': ['#ffffffd9', '#ffffff1f'],
    '--skeu-key-light': ['#ffffff8c', '#ffffff4d'],
    '--skeu-shade': ['#00000026', '#00000066'],
    '--skeu-cast': ['#4a352024', '#00000066'],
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
    '--skeu-sheet-side': ['#e9e4dc', '#1b1613'],
    '--skeu-tint': '9%',
    '--skeu-edge': ['#4a352017', '#00000040'],
    '--skeu-score': ['#4a35201f', '#00000073'],

    // Keys and knobs.
    '--skeu-key': PAPER,
    '--skeu-key-texture': 'none',
    '--skeu-key-sheen': 'none',
    '--skeu-key-sheen-down': 'linear-gradient(rgb(0 0 0 / 0.14), rgb(0 0 0 / 0.04))',
    '--skeu-travel': '2px',
    '--skeu-knob': PAPER,
    '--skeu-knob-scale': '1.1',

    // Wells and grooves.
    '--skeu-well': PAPER,
    '--skeu-well-shade': ['#4a35203d', '#00000099'],
    '--skeu-well-rim': ['#4a35201a', '#00000040'],
    '--skeu-groove': '10px',
  },

  tokens: {
    '--color-background-body': PAPER,
    '--color-background-surface': PAPER,
    '--color-background-card': PAPER,
    '--color-background-popover': PAPER,
    '--color-background-muted': PAPER,
    '--color-text-primary': ['#40372f', '#f3eadf'],
    '--color-text-secondary': ['#665b50', '#c9bcac'],
    '--color-accent': ['#6f6458', '#d6c8b6'],
    '--color-on-accent': ['#ffffff', '#2e251c'],
    '--color-text-accent': ['#5d4f3f', '#e6d9c6'],
    // Darker than the palette's, to hold 4.5:1 over grain and sheen.
    '--color-on-warning-muted': ['#543c00', '#ffd65c'],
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
    '--color-border': ['#4a352017', '#00000033'],
    '--color-border-control': ['#ece8e1', '#3f362f'],

    '--radius-inner': '8px',
    '--radius-element': '12px',
    '--radius-container': '20px',

    '--shadow-low':
      '0 2px 2px light-dark(#4a40351f, #00000059), 0 5px 10px light-dark(#4a40352e, #00000066)',
    '--shadow-med':
      '0 3px 3px light-dark(#4a40351a, #00000059), 0 12px 22px light-dark(#4a403540, #00000080)',
    '--shadow-high':
      '0 6px 8px light-dark(#4a403526, #00000066), 0 28px 56px light-dark(#4a403559, #000000a6)',
  },

  components: physicalComponents,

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

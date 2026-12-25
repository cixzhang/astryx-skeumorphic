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
 * Smooth, heavy cards in warm greys, like the pages of a photo album.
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
      family: 'Zilla Slab',
      fallbacks: 'Rockwell, "Roboto Slab", Georgia, serif',
      weight: 'semibold',
    },
  },
  motion: {fast: 110, medium: 280, slow: 700, ratio: 0.75},

  localTokens: {
    // Lamp: the light a top edge catches, and the three depths of shade.
    '--skeu-light': ['#ffffffd9', '#ffffff1f'],
    '--skeu-key-light': ['#ffffff8c', '#ffffff4d'],
    '--skeu-shade': ['#00000026', '#00000066'],
    '--skeu-cast': ['#4a403526', '#00000073'],
    '--skeu-side-shade': '14%',
    '--skeu-rim-shade': '11%',

    // Ground and sheets.
    '--skeu-ground-texture': 'none',
    '--skeu-ground-size': 'auto',
    // What a part stands on. The page, until a sheet says otherwise.
    '--skeu-surface': 'var(--color-background-body)',
    '--skeu-surface-texture': 'var(--skeu-ground-texture)',
    '--skeu-sheet-texture': 'none',
    '--skeu-sheet-sheen': 'none',
    '--skeu-sheet-depth': '2px',
    '--skeu-sheet-side': ['#d6d0c7', '#1c1917'],
    '--skeu-tint': '9%',
    '--skeu-edge': ['#4a40351f', '#00000066'],
    '--skeu-score': ['#4a40351f', '#00000099'],

    // Keys and knobs.
    '--skeu-key': ['#f3f0ea', '#4d4741'],
    '--skeu-key-texture': 'none',
    '--skeu-key-sheen': 'linear-gradient(rgb(255 255 255 / 0.16), rgb(0 0 0 / 0.05))',
    '--skeu-key-sheen-down': 'linear-gradient(rgb(0 0 0 / 0.14), rgb(0 0 0 / 0.04))',
    '--skeu-travel': '3px',
    '--skeu-knob': ['#fcfaf6', '#d3cbc1'],
    '--skeu-knob-scale': '1.1',

    // Wells and grooves.
    '--skeu-well': ['#f1eee9', '#1e1b19'],
    '--skeu-well-shade': ['#4a403524', '#000000a6'],
    '--skeu-well-rim': ['#4a403517', '#00000080'],
    '--skeu-groove': '10px',
  },

  tokens: {
    '--color-background-body': ['#fcfbf9', '#242322'],
    '--color-background-surface': ['#ffffff', '#353331'],
    '--color-background-card': ['#ffffff', '#353331'],
    '--color-background-popover': ['#ffffff', '#3f3c39'],
    '--color-background-muted': ['#f3f1ec', '#1e1b19'],
    '--color-text-primary': ['#37322d', '#f4f0ea'],
    '--color-text-secondary': ['#5a534b', '#c6beb4'],
    '--color-accent': ['#675d53', '#d6cabb'],
    '--color-on-accent': ['#ffffff', '#2b2621'],
    '--color-text-accent': ['#574d44', '#e2d7c9'],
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
    '--color-border': ['#4a40351f', '#00000040'],
    '--color-border-control': ['#dbd5cc', '#5c564f'],

    '--radius-inner': '6px',
    '--radius-element': '10px',
    '--radius-container': '16px',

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

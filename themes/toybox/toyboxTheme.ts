import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {cardstockTheme} from 'astryx-skeumorphic/themes/cardstock';

/** Pegboard holes, kept faint because text sits directly on the ground. */
const pegboard =
  'radial-gradient(circle at 50% 46%, #0000001f 0 2.5px, transparent 3px), radial-gradient(circle at 50% 54%, #ffffff2e 0 3px, transparent 3.5px)';

/** The hard window reflection that says "glossy plastic". */
const gloss =
  'linear-gradient(rgb(255 255 255 / 0.38), rgb(255 255 255 / 0.1) 46%, transparent 47%, rgb(0 0 0 / 0.06))';

/** Chunky injection-moulded plastic on a pegboard. */
export const toyboxTheme = defineTheme({
  name: 'toybox',
  extends: cardstockTheme,

  palette: themePalette({
    accent: '#6a35c9',
    neutral: '#76708a',
    recipe: 'astryx-oklch-v2',
  }),

  typography: {
    scale: {base: 15, ratio: 1.22},
    body: {family: 'Nunito', fallbacks: 'ui-rounded, system-ui, sans-serif'},
    heading: {
      family: 'Nunito',
      fallbacks: 'ui-rounded, system-ui, sans-serif',
      weight: 'bold',
    },
  },
  motion: {fast: 130, medium: 320, slow: 800, ratio: 0.75},

  localTokens: {
    '--skeu-rim-shade': '38%',
    '--skeu-tint': '12%',
    '--skeu-light': ['#ffffff', '#ffffff40'],
    '--skeu-key-light': ['#ffffffb3', '#ffffff80'],
    '--skeu-shade': ['#2b174d2e', '#00000059'],
    '--skeu-cast': ['#5c3a0040', '#00000080'],
    '--skeu-side-shade': '26%',

    '--skeu-ground-texture': pegboard,
    '--skeu-ground-size': '28px 28px',
    '--skeu-sheet-texture': 'none',
    '--skeu-sheet-sheen':
      'linear-gradient(rgb(255 255 255 / 0.12), transparent 40%, rgb(0 0 0 / 0.02))',
    '--skeu-sheet-depth': '6px',
    '--skeu-sheet-side': ['#d9cfe6', '#251a40'],
    '--skeu-edge': ['#2b174d29', '#00000059'],
    '--skeu-score': ['#2b174d33', '#00000080'],

    '--skeu-key': ['#ffffff', '#5e4c8c'],
    '--skeu-key-texture': 'none',
    '--skeu-key-sheen': gloss,
    '--skeu-key-sheen-down': 'linear-gradient(rgb(0 0 0 / 0.12), rgb(255 255 255 / 0.12))',
    '--skeu-travel': '5px',
    '--skeu-knob': ['#ffffff', '#f4efff'],
    '--skeu-knob-scale': '1.35',

    '--skeu-well': ['#e9e2f3', '#1e1536'],
    '--skeu-well-shade': ['#2b174d4d', '#000000a6'],
    '--skeu-well-rim': ['#2b174d26', '#00000080'],
    '--skeu-groove': '14px',
  },

  tokens: {
    '--shadow-low':
      '0 2px 2px light-dark(#4a40351f, #00000059), 0 5px 10px light-dark(#4a40352e, #00000066)',
    '--shadow-med':
      '0 3px 3px light-dark(#4a40351a, #00000059), 0 12px 22px light-dark(#4a403540, #00000080)',
    '--shadow-high':
      '0 6px 8px light-dark(#4a403526, #00000066), 0 28px 56px light-dark(#4a403559, #000000a6)',
    '--color-background-body': ['#e9dcb4', '#2d2640'],
    '--color-background-surface': ['#ffffff', '#40316b'],
    '--color-background-card': ['#ffffff', '#40316b'],
    '--color-background-popover': ['#ffffff', '#4b3a7b'],
    '--color-background-muted': ['#e9e2f3', '#1e1536'],
    '--color-text-primary': ['#24163d', '#fbf8ff'],
    '--color-text-secondary': ['#584a70', '#dcd4f0'],
    '--color-accent': ['#6a35c9', '#ffd24a'],
    '--color-on-accent': ['#ffffff', '#2b1c00'],
    '--color-text-accent': ['#5b28b8', '#ffd96b'],
    '--color-on-warning-muted': ['#543c00', '#ffe08a'],
    '--color-text-green': ['#0d4f24', '#d2ffd2'],
    '--color-text-yellow': ['#543c00', '#ffe69c'],
    '--color-border': ['#2b174d1a', '#00000040'],
    '--color-border-control': ['#8a7ca3', '#9484bd'],
    '--radius-inner': '9px',
    '--radius-element': '14px',
    '--radius-container': '24px',
  },

  components: {
    button: {base: {fontWeight: 'var(--font-weight-bold)'}},
    'toggle-button': {base: {fontWeight: 'var(--font-weight-bold)'}},
  },
});

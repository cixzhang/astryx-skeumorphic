import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {cardstockTheme} from 'astryx-skeumorphic/themes/cardstock';
import {snowcap, snowfall} from './materials';

const OWN_KEY_IMAGE = 'var(--skeu-key-sheen), var(--skeu-key-texture)';
const capped = {
  backgroundImage: `${snowcap}, ${OWN_KEY_IMAGE}`,
  backgroundRepeat: 'repeat-x, repeat, repeat',
  backgroundPosition: '0 0, 0 0, 0 0',
  backgroundBlendMode: 'normal, normal, hard-light',
};
// `extends` replaces a nested state block whole when the key matches, so these
// spell the same state differently and add to the base's block instead.
const PRESS = ':where(*):active:where(:not(:disabled,[aria-disabled="true"]))';
// The snow is knocked off by the press.
const shaken = {
  backgroundImage: `${snowcap}, var(--skeu-key-sheen-down), var(--skeu-key-texture)`,
  backgroundPosition: '0 -9px, 0 0, 0 0',
};

const CANDY =
  'linear-gradient(rgb(255 255 255 / 0.5), transparent 45%, rgb(0 0 0 / 0.16)), repeating-linear-gradient(115deg, #c8202f 0 8px, #fff7f2 8px 16px)';
/** Satin ribbon with a stitched gold edge, wrapped over the top of a card. */
const RIBBON =
  'linear-gradient(#e3b341 0 1px, transparent 1px 9px, #e3b341 9px 10px), linear-gradient(90deg, #a51726, #dc3444 18%, #b01b2a 38%, #e04352 62%, #a51726 82%, #cf2b3b)';

/** Gift wrap, satin ribbon, candy cane and a little snow. */
export const holidayTheme = defineTheme({
  name: 'holiday',
  extends: cardstockTheme,

  palette: themePalette({
    accent: '#14603f',
    neutral: '#6d7570',
    danger: '#b81c2b',
    recipe: 'astryx-oklch-v2',
  }),

  typography: {
    heading: {
      family: 'Zilla Slab',
      fallbacks: 'Rockwell, "Roboto Slab", Georgia, serif',
    },
  },

  localTokens: {
    '--skeu-side-shade': '30%',
    '--skeu-rim-shade': '42%',
    '--skeu-tint': '12%',
    '--skeu-ground-texture': snowfall,
    '--skeu-ground-size': '220px 220px',
    '--skeu-sheet-depth': '3px',
    '--skeu-sheet-side': ['#d3cabb', '#06170f'],
    '--skeu-cast': ['#2b1a1033', '#00000073'],
    '--skeu-edge': ['#3a2a1a26', '#00000066'],
    '--skeu-score': ['#3a2a1a40', '#00000099'],

    '--skeu-key': ['#f7e7c3', '#2f5d49'],
    '--skeu-key-texture': 'none',
    '--skeu-key-sheen':
      'linear-gradient(rgb(255 255 255 / 0.24), rgb(255 255 255 / 0.04) 50%, rgb(0 0 0 / 0.08))',
    '--skeu-travel': '4px',
    // Glass baubles.
    '--skeu-knob': ['#e0b03c', '#f0c659'],
    '--skeu-knob-scale': '1.25',

    '--skeu-well': ['#ece3d6', '#0b2218'],
    '--skeu-well-shade': ['#3a2a1a4d', '#000000a6'],
    '--skeu-well-rim': ['#3a2a1a33', '#00000080'],
    '--skeu-groove': '12px',
  },

  tokens: {
    '--shadow-low':
      '0 2px 2px light-dark(#4a40351f, #00000059), 0 5px 10px light-dark(#4a40352e, #00000066)',
    '--shadow-med':
      '0 3px 3px light-dark(#4a40351a, #00000059), 0 12px 22px light-dark(#4a403540, #00000080)',
    '--shadow-high':
      '0 6px 8px light-dark(#4a403526, #00000066), 0 28px 56px light-dark(#4a403559, #000000a6)',
    '--color-background-body': ['#c4ceca', '#162c23'],
    '--color-background-surface': ['#fffaf3', '#1b4433'],
    '--color-background-card': ['#fffaf3', '#1b4433'],
    '--color-background-popover': ['#fffcf7', '#22503d'],
    '--color-background-muted': ['#ece3d6', '#0b2218'],
    '--color-text-primary': ['#1d2a23', '#fbf6ec'],
    '--color-text-secondary': ['#46544c', '#c3d3c9'],
    '--color-accent': ['#14603f', '#f2c755'],
    '--color-on-accent': ['#ffffff', '#2a1c00'],
    '--color-text-accent': ['#14603f', '#f7d57a'],
    '--color-error': ['#b81c2b', '#ff8a86'],
    '--color-border': ['#3a2a1a1f', '#00000040'],
    '--color-border-control': ['#84796a', '#7da08f'],
    '--radius-inner': '6px',
    '--radius-element': '10px',
    '--radius-container': '12px',
  },

  components: {
    // The first two layers are the ribbon; the rest is the usual sheet.
    card: {
      base: {
        padding: 'var(--spacing-5)',
        backgroundImage: `${RIBBON}, var(--skeu-sheet-sheen), var(--skeu-sheet-texture)`,
        backgroundSize: '100% 10px, 100% 10px, auto, auto',
        backgroundRepeat: 'no-repeat, no-repeat, repeat, repeat',
        backgroundBlendMode: 'normal, normal, normal, hard-light',
      },
      'variant:transparent': {backgroundImage: 'none'},
      'variant:muted': {backgroundImage: 'none'},
    },
    'clickable-card': {base: {backgroundSize: 'auto', backgroundRepeat: 'repeat', backgroundBlendMode: 'normal, hard-light'}},
    'selectable-card': {base: {backgroundSize: 'auto', backgroundRepeat: 'repeat', backgroundBlendMode: 'normal, hard-light'}},
    button: {
      'variant:primary': {...capped, [PRESS]: shaken},
      'variant:destructive': {...capped, [PRESS]: shaken},
    },
    'slider-thumb': {
      base: {
        backgroundImage:
          'radial-gradient(circle at 34% 28%, rgb(255 255 255 / 0.95), transparent 32%), radial-gradient(circle at 60% 75%, rgb(120 60 0 / 0.45), transparent 60%)',
        backgroundBlendMode: 'normal',
      },
    },
    'switch-thumb': {
      base: {
        backgroundImage:
          'radial-gradient(circle at 34% 28%, rgb(255 255 255 / 0.95), transparent 32%), radial-gradient(circle at 60% 75%, rgb(120 60 0 / 0.45), transparent 60%)',
        backgroundBlendMode: 'normal',
      },
    },
    'progress-bar-fill': {base: {backgroundImage: CANDY}},
  },
});

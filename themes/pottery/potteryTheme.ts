import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {cardstockTheme} from 'astryx-skeumorphic/themes/cardstock';
import {stoneware, thrownClay} from './materials';

// `extends` replaces a nested state block whole when the key matches, so these
// spell the same state differently and add to the base's block instead.
const PRESS = ':where(*):active:where(:not(:disabled,[aria-disabled="true"]))';
const OWN = ':is(.astryx-button):where(:not(:disabled,[aria-disabled="true"]))';

/**
 * A glazed tile. Glaze thins and shows the clay at the rim, pools dark along
 * the bottom, and stops short of the bare clay foot the tile stands on.
 */
const glazed = (isDown: boolean) => ({
  boxShadow: [
    'inset 0 0 0 1.5px var(--clay-rim)',
    `inset 0 ${isDown ? '3px 6px' : '-4px 6px'} rgb(0 0 0 / ${isDown ? 0.3 : 0.2})`,
    '0 0 0 1px var(--clay-foot-dark)',
    `0 ${isDown ? '0px' : 'var(--skeu-travel)'} 0 1px var(--clay-foot)`,
    `0 ${isDown ? '1px 1px' : 'calc(var(--skeu-travel) + 3px) 6px'} 0 var(--skeu-cast)`,
  ].join(', '),
});

const pressed = {...glazed(true), transform: 'translateY(var(--skeu-travel))'};

// Nothing off the wheel has four identical corners.
const HAND_CUT = '13px 10px 12px 9px';

/** Speckled stoneware, bare terracotta and thick glossy glaze. */
export const potteryTheme = defineTheme({
  name: 'pottery',
  extends: cardstockTheme,

  palette: themePalette({
    accent: '#1f4f86',
    neutral: '#7a6d63',
    recipe: 'astryx-oklch-v2',
  }),

  typography: {
    scale: {base: 16, ratio: 1.2},
    body: {family: 'Alegreya Sans', fallbacks: 'Optima, Candara, system-ui, sans-serif'},
    heading: {family: 'Fraunces', fallbacks: '"Iowan Old Style", Georgia, serif', weight: 'semibold'},
  },
  // Fired clay is heavy.
  motion: {fast: 150, medium: 320, slow: 800, ratio: 0.75},

  localTokens: {
    '--skeu-side-shade': '30%',
    '--skeu-rim-shade': '42%',
    '--skeu-tint': '12%',
    '--clay-foot': ['#b4633f', '#8f4a2d'],
    '--clay-foot-dark': ['#7d3f25', '#3a1b0f'],
    '--clay-rim': ['#ffffff59', '#ffffff40'],

    '--skeu-light': ['#ffffffb3', '#ffffff24'],
    '--skeu-cast': ['#4a200f40', '#00000080'],
    '--skeu-ground-texture': thrownClay,
    '--skeu-sheet-texture': stoneware,
    '--skeu-sheet-sheen': 'linear-gradient(rgb(255 255 255 / 0.1), transparent 30%, rgb(0 0 0 / 0.04))',
    '--skeu-sheet-depth': '5px',
    '--skeu-sheet-side': ['#c4b7a3', '#1c1411'],
    '--skeu-edge': ['#4a200f26', '#00000066'],
    '--skeu-score': ['#4a200f47', '#00000099'],

    '--skeu-key': ['#d3e4d8', '#5f5047'],
    '--skeu-key-texture': 'none',
    // A soft kiln-window reflection, off centre.
    '--skeu-key-sheen':
      'radial-gradient(ellipse 60% 55% at 28% 12%, rgb(255 255 255 / 0.38), transparent), linear-gradient(transparent 60%, rgb(0 0 0 / 0.08))',
    '--skeu-key-sheen-down': 'linear-gradient(rgb(0 0 0 / 0.16), transparent)',
    '--skeu-travel': '4px',
    '--skeu-knob': ['#d3e4d8', '#b9d8c8'],
    '--skeu-knob-scale': '1.25',

    // Bare fired clay inside every hollow.
    '--skeu-well': ['#e0cdb9', '#1d1512'],
    '--skeu-well-shade': ['#4a200f59', '#000000a6'],
    '--skeu-well-rim': ['#4a200f33', '#00000080'],
    '--skeu-groove': '12px',
  },

  tokens: {
    '--shadow-low':
      '0 2px 2px light-dark(#4a40351f, #00000059), 0 5px 10px light-dark(#4a40352e, #00000066)',
    '--shadow-med':
      '0 3px 3px light-dark(#4a40351a, #00000059), 0 12px 22px light-dark(#4a403540, #00000080)',
    '--shadow-high':
      '0 6px 8px light-dark(#4a403526, #00000066), 0 28px 56px light-dark(#4a403559, #000000a6)',
    '--color-background-body': ['#bfa292', '#2e231f'],
    '--color-background-surface': ['#f1ebdf', '#46382f'],
    '--color-background-card': ['#f1ebdf', '#46382f'],
    '--color-background-popover': ['#f6f1e7', '#524238'],
    '--color-background-muted': ['#e0cdb9', '#1d1512'],
    '--color-text-primary': ['#2a1a12', '#f8f0e6'],
    '--color-text-secondary': ['#45332a', '#d3c3b5'],
    '--color-accent': ['#1f4f86', '#9ad4bd'],
    '--color-on-accent': ['#ffffff', '#0e2a20'],
    '--color-text-accent': ['#1b4678', '#acdfcb'],
    '--color-border': ['#4a200f1f', '#00000040'],
    '--color-border-control': ['#8c6c58', '#9a8576'],
    '--radius-inner': '6px',
    '--radius-element': '11px',
    '--radius-container': '16px',
  },

  components: {
    button: {
      base: {borderRadius: HAND_CUT, ...glazed(false), [PRESS]: pressed},
    },
    'toggle-button': {
      base: {
        [OWN]: {borderRadius: HAND_CUT, ...glazed(false)},
        [OWN + PRESS]: pressed,
      },
      'isPressed:true': {
        [OWN]: glazed(true),
        [`${OWN}:hover`]: glazed(true),
      },
    },
  },
});

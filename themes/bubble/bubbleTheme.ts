import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {cardstockTheme} from 'astryx-skeumorphic/themes/cardstock';
import {bubbles} from './materials';

// `extends` replaces a nested state block whole when the key matches, so these
// spell the same state differently and add to the base's block instead.
const PRESS = ':where(*):active:where(:not(:disabled,[aria-disabled="true"]))';
const OWN = ':is(.astryx-button):where(:not(:disabled,[aria-disabled="true"]))';

/**
 * Soap film is clear in the middle and shows its colours at the rim, where the
 * eye looks along it. `depth` is how far in from the edge the colours reach.
 */
const film = (depth: number, isSquashed = false) =>
  [
    `inset 0 0 0 1px rgb(255 255 255 / 0.7)`,
    `inset ${depth}px 0 ${depth * 1.6}px light-dark(#ff7ad966, #ff7ad97a)`,
    `inset -${depth}px 0 ${depth * 1.6}px light-dark(#3fd5ff80, #3fd5ff7a)`,
    `inset 0 -${depth}px ${depth * 1.6}px light-dark(#ffe45c73, #9dff8a59)`,
    `0 ${isSquashed ? '1px 3px' : '5px 12px'} var(--skeu-cast)`,
  ].join(', ');

/** Air inside: it spreads sideways as it is pushed down, then wobbles back. */
const squash = {transform: 'scale(1.05, 0.86)', boxShadow: film(6, true)};
const WOBBLE = 'cubic-bezier(0.3, 2.4, 0.5, 0.8)';
const SHINE =
  'radial-gradient(ellipse 38% 26% at 24% 24%, rgb(255 255 255 / 0.95), transparent), radial-gradient(ellipse 14% 12% at 80% 78%, rgb(255 255 255 / 0.7), transparent)';

/** Soap film and bath water. Buttons are bubbles, and they squash. */
export const bubbleTheme = defineTheme({
  name: 'bubble',
  extends: cardstockTheme,

  palette: themePalette({
    accent: '#0a6fb5',
    neutral: '#647784',
    recipe: 'astryx-oklch-v2',
  }),

  typography: {
    scale: {base: 15, ratio: 1.22},
    body: {family: 'Quicksand', fallbacks: 'ui-rounded, system-ui, sans-serif', weight: 'medium'},
    heading: {family: 'Quicksand', fallbacks: 'ui-rounded, system-ui, sans-serif', weight: 'bold'},
  },
  motion: {fast: 260, medium: 420, slow: 900, ratio: 0.75, character: 'expressive'},

  localTokens: {
    '--skeu-side-shade': '30%',
    '--skeu-rim-shade': '42%',
    '--skeu-tint': '12%',
    '--skeu-light': ['#ffffff', '#ffffff40'],
    '--skeu-key-light': ['#ffffff', '#ffffff80'],
    '--skeu-shade': ['#0a4c6b1f', '#00000040'],
    '--skeu-cast': ['#0a4c6b33', '#00000066'],

    '--skeu-ground-texture': bubbles,
    '--skeu-ground-size': '360px 360px',
    '--skeu-sheet-texture': 'none',
    '--skeu-sheet-sheen':
      'linear-gradient(130deg, light-dark(#ff9be626, #ff9be61f), transparent 30%, light-dark(#7fe3ff33, #7fe3ff1f) 60%, light-dark(#fff29a33, #b4ffa81a) 85%, transparent)',
    '--skeu-sheet-depth': '0px',
    '--skeu-sheet-side': ['#ffffff00', '#ffffff00'],
    '--skeu-edge': ['#0a4c6b26', '#ffffff33'],
    '--skeu-score': ['#0a4c6b40', '#ffffff40'],

    '--skeu-key': ['#eefaff', '#2c6079'],
    '--skeu-key-texture': 'none',
    '--skeu-key-sheen': 'none',
    '--skeu-key-sheen-down': 'none',
    '--skeu-travel': '0px',
    '--skeu-knob': ['#e8f8ff', '#a8dcf0'],
    '--skeu-knob-scale': '1.4',

    '--skeu-well': ['#cfeaf4', '#0a2836'],
    '--skeu-well-shade': ['#0a4c6b40', '#00000080'],
    '--skeu-well-rim': ['#0a4c6b26', '#ffffff1f'],
    '--skeu-groove': '14px',
  },

  tokens: {
    // Quicksand is thin at 400.
    '--font-weight-normal': '500',
    '--color-background-body': ['#bbd5de', '#172e39'],
    '--color-background-surface': ['#f6fdff', '#174558'],
    '--color-background-card': ['#f6fdffd9', '#174558e0'],
    '--color-background-popover': ['#f6fdff', '#1c4e63'],
    '--color-background-muted': ['#cfeaf4', '#0a2836'],
    '--color-text-primary': ['#0b2c3d', '#f2fbff'],
    '--color-text-secondary': ['#35566a', '#c8e4ef'],
    '--color-accent': ['#0a6fb5', '#8fe0ff'],
    '--color-on-accent': ['#ffffff', '#04283a'],
    '--color-text-accent': ['#07588f', '#a6e7ff'],
    '--color-border': ['#ffffffb3', '#ffffff33'],
    '--color-border-control': ['#5b8ba0', '#6ea6bd'],
    '--radius-inner': '10px',
    '--radius-element': '18px',
    '--radius-container': '30px',
    '--shadow-low':
      'inset 0 0 0 1px light-dark(#ffffff, #ffffff4d), 0 10px 26px light-dark(#0a4c6b38, #00000066)',
    '--shadow-med':
      'inset 0 0 0 1px light-dark(#ffffff, #ffffff4d), 0 16px 36px light-dark(#0a4c6b4d, #00000080)',
    '--shadow-high':
      'inset 0 0 0 1px light-dark(#ffffff, #ffffff4d), 0 30px 70px light-dark(#0a4c6b66, #000000a6)',
  },

  components: {
    button: {
      base: {
        borderRadius: '999px',
        boxShadow: film(5),
        transitionTimingFunction: WOBBLE,
        fontWeight: 'var(--font-weight-bold)',
        [PRESS]: squash,
      },
    },
    'toggle-button': {
      base: {
        [OWN]: {
          borderRadius: '999px',
          boxShadow: film(5),
          transitionTimingFunction: WOBBLE,
          fontWeight: 'var(--font-weight-bold)',
        },
        [OWN + PRESS]: squash,
      },
      // Popped: only the wet ring is left.
      'isPressed:true': {
        [OWN]: {
          backgroundColor: 'var(--skeu-well)',
          boxShadow: 'inset 0 2px 5px var(--skeu-well-shade), 0 0 0 2px var(--color-accent)',
          transform: 'none',
        },
        [`${OWN}:hover`]: {
          boxShadow: 'inset 0 2px 5px var(--skeu-well-shade), 0 0 0 2px var(--color-accent)',
          transform: 'none',
        },
      },
    },
    'slider-thumb': {base: {backgroundImage: SHINE, backgroundBlendMode: 'normal', boxShadow: film(3)}},
    'switch-thumb': {base: {backgroundImage: SHINE, backgroundBlendMode: 'normal', boxShadow: film(3)}},
    'segmented-control': {base: {borderRadius: '999px'}},
    'segmented-control-item': {
      base: {borderRadius: '999px'},
      selected: {boxShadow: film(3)},
    },
    'checkbox-indicator': {base: {borderRadius: '50%'}},
    token: {base: {borderRadius: '999px', boxShadow: film(2)}},
    'status-dot': {base: {backgroundImage: SHINE}},
    // Fizz rising along the fill.
    'progress-bar-fill': {
      base: {
        backgroundImage:
          'radial-gradient(circle at 30% 35%, rgb(255 255 255 / 0.9) 0 1.5px, transparent 2px), radial-gradient(circle at 70% 65%, rgb(255 255 255 / 0.6) 0 2px, transparent 2.5px), linear-gradient(rgb(255 255 255 / 0.4), transparent 60%)',
        backgroundSize: '22px 14px, 34px 14px, auto',
      },
    },
  },
});

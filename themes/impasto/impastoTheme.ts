import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {cardstockTheme} from 'astryx-skeumorphic/themes/cardstock';
import {bristle, primed, wall} from './materials';

// `extends` replaces a nested state block whole when the key matches, so these
// spell the same state differently and add to the base's block instead.
const PRESS = ':where(*):active:where(:not(:disabled,[aria-disabled="true"]))';
const OWN = ':is(.astryx-button):where(:not(:disabled,[aria-disabled="true"]))';

/** A dab from a flat brush: heavier at one end, never quite square. */
const DAB = '15px 7px 13px 6px';

/**
 * Paint stands in ridges: a wet highlight along the top and left where the
 * brush lifted, and a soft lip of its own colour squeezed out below.
 */
const dab = (isDown: boolean) => ({
  boxShadow: [
    `inset 1px ${isDown ? '1px 1px' : '2px 1px'} rgb(255 255 255 / ${isDown ? 0.15 : 0.45})`,
    `inset -2px ${isDown ? '2px 5px' : '-3px 4px'} rgb(0 0 0 / ${isDown ? 0.24 : 0.16})`,
    `0 0 0 ${isDown ? '2px' : '0.5px'} color-mix(in oklab, var(--skeu-face), black 14%)`,
    `1px ${isDown ? '1px' : 'var(--skeu-travel)'} 0 0 color-mix(in oklab, var(--skeu-face), black 26%)`,
    `2px ${isDown ? '2px 2px' : 'calc(var(--skeu-travel) + 3px) 5px'} 0 var(--skeu-cast)`,
  ].join(', '),
});
// Pushed with a palette knife: it flattens and spreads.
const pressed = {...dab(true), transform: 'translateY(2px) scale(1.015, 0.95)'};

/** Oil on canvas after Degas: dusty teal, rose and ochre in thick strokes. */
export const impastoTheme = defineTheme({
  name: 'impasto',
  extends: cardstockTheme,

  palette: themePalette({
    accent: '#2b5f6e',
    neutral: '#77736b',
    recipe: 'astryx-oklch-v2',
  }),

  typography: {
    scale: {base: 15, ratio: 1.25},
    body: {family: 'Mulish', fallbacks: 'system-ui, sans-serif'},
    heading: {family: 'EB Garamond', fallbacks: 'Garamond, Georgia, serif', weight: 'semibold'},
  },
  motion: {fast: 170, medium: 340, slow: 850, ratio: 0.75},

  localTokens: {
    '--skeu-side-shade': '30%',
    '--skeu-rim-shade': '42%',
    '--skeu-tint': '12%',
    '--skeu-light': ['#ffffffa6', '#ffffff1f'],
    '--skeu-cast': ['#2a262040', '#00000073'],
    '--skeu-ground-texture': wall,
    '--skeu-sheet-texture': primed,
    '--skeu-sheet-depth': '3px',
    // The raw canvas edge, wrapped round its stretcher.
    '--skeu-sheet-side': ['#c9b896', '#171d1f'],
    '--skeu-edge': ['#3a332626', '#00000059'],
    '--skeu-score': ['#3a33264d', '#00000099'],

    '--skeu-key': ['#eccabf', '#50636a'],
    '--skeu-key-texture': bristle,
    '--skeu-key-sheen': 'linear-gradient(100deg, rgb(255 255 255 / 0.12), transparent 45%, rgb(0 0 0 / 0.06))',
    '--skeu-key-sheen-down': 'linear-gradient(rgb(0 0 0 / 0.1), rgb(0 0 0 / 0.02))',
    '--skeu-travel': '3px',
    '--skeu-knob': ['#dd8a6c', '#e8b98e'],
    '--skeu-knob-scale': '1.2',

    '--skeu-well': ['#e3dccd', '#1c2629'],
    '--skeu-well-shade': ['#3a332640', '#00000099'],
    '--skeu-well-rim': ['#3a332629', '#00000080'],
    '--skeu-groove': '11px',
  },

  tokens: {
    '--shadow-low':
      '0 2px 2px light-dark(#4a40351f, #00000059), 0 5px 10px light-dark(#4a40352e, #00000066)',
    '--shadow-med':
      '0 3px 3px light-dark(#4a40351a, #00000059), 0 12px 22px light-dark(#4a403540, #00000080)',
    '--shadow-high':
      '0 6px 8px light-dark(#4a403526, #00000066), 0 28px 56px light-dark(#4a403559, #000000a6)',
    '--color-background-body': ['#bac3bf', '#273135'],
    '--color-background-surface': ['#f7f1e6', '#34454b'],
    '--color-background-card': ['#f7f1e6', '#34454b'],
    '--color-background-popover': ['#faf6ed', '#3f5259'],
    '--color-background-muted': ['#e3dccd', '#1c2629'],
    '--color-text-primary': ['#23282a', '#f7f0e4'],
    '--color-text-secondary': ['#434948', '#d5dad3'],
    '--color-accent': ['#2b5f6e', '#f0b095'],
    '--color-on-accent': ['#ffffff', '#33150a'],
    '--color-text-accent': ['#265563', '#ffdccd'],
    '--color-border': ['#3a33261f', '#00000040'],
    '--color-border-control': ['#80796c', '#83969a'],
    '--radius-inner': '4px',
    '--radius-element': '9px',
    '--radius-container': '5px',
  },

  components: {
    button: {base: {borderRadius: DAB, ...dab(false), [PRESS]: pressed}},
    'toggle-button': {
      base: {
        [OWN]: {borderRadius: DAB, ...dab(false)},
        [OWN + PRESS]: pressed,
      },
      'isPressed:true': {[OWN]: pressed, [`${OWN}:hover`]: pressed},
    },
    'slider-thumb': {base: {borderRadius: '55% 45% 52% 48%'}},
    'progress-bar-fill': {
      base: {
        backgroundImage: `linear-gradient(rgb(255 255 255 / 0.22), transparent 60%), ${bristle}`,
        backgroundBlendMode: 'normal, hard-light',
      },
    },
  },
});

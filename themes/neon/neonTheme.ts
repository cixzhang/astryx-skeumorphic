import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {cardstockTheme} from 'astryx-skeumorphic/themes/cardstock';
import {brick} from './materials';

// `extends` replaces a nested state block whole when the key matches, so these
// spell the same state differently and add to the base's block instead.
const PRESS = ':where(*):active:where(:not(:disabled,[aria-disabled="true"]))';
const OWN = ':is(.astryx-button):where(:not(:disabled,[aria-disabled="true"]))';

const fade = (color: string, percent: number) =>
  `color-mix(in srgb, ${color} ${percent}%, transparent)`;

/**
 * A lamp behind acrylic. Pressing closes the circuit: the part brightens and
 * throws more light on the wall. Five shadows in both states, to interpolate.
 */
const lit = (color: string, isStruck: boolean) => ({
  boxShadow: [
    `inset 0 0 ${isStruck ? '14px' : '8px'} rgb(255 255 255 / ${isStruck ? 0.75 : 0.35})`,
    `inset 0 0 0 1px rgb(255 255 255 / ${isStruck ? 0.7 : 0.35})`,
    `0 0 0 1px ${color}`,
    `0 0 ${isStruck ? '18px 3px' : '10px 0'} ${fade(color, isStruck ? 90 : 60)}`,
    `0 0 ${isStruck ? '56px 10px' : '26px 0'} ${fade(color, isStruck ? 60 : 28)}`,
  ].join(', '),
});

/** The same part switched off: dark acrylic with a thin tube round its edge. */
const tube = (color: string, isStruck: boolean) => ({
  boxShadow: [
    `inset 0 0 ${isStruck ? '16px' : '6px'} ${fade(color, isStruck ? 70 : 22)}`,
    'inset 0 0 0 0 transparent',
    `0 0 0 1.5px ${color}`,
    `0 0 ${isStruck ? '16px 2px' : '7px 0'} ${fade(color, isStruck ? 80 : 40)}`,
    `0 0 ${isStruck ? '44px 6px' : '16px 0'} ${fade(color, isStruck ? 45 : 14)}`,
  ].join(', '),
});

const PINK = 'var(--color-accent)';
const CYAN = 'var(--neon-second)';
const struck = {
  transform: 'scale(0.98)',
  backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.35), transparent 75%)',
};

/** Neon tubes and lit acrylic on painted brick. Parts give off light. */
export const neonTheme = defineTheme({
  name: 'neon',
  extends: cardstockTheme,

  palette: themePalette({
    accent: '#c4005f',
    neutral: '#6b7078',
    recipe: 'astryx-oklch-v2',
  }),

  typography: {
    scale: {base: 14, ratio: 1.22},
    body: {family: 'Sora', fallbacks: 'system-ui, sans-serif'},
    heading: {family: 'Sora', fallbacks: 'system-ui, sans-serif', weight: 'semibold'},
  },
  // Light comes up at once and dies away slowly.
  motion: {fast: 180, medium: 320, slow: 800, ratio: 0.75},

  localTokens: {
    '--skeu-side-shade': '30%',
    '--skeu-rim-shade': '42%',
    '--skeu-tint': '12%',
    '--neon-second': ['#007d93', '#2ee6f6'],

    '--skeu-light': ['#ffffff', '#ffffff14'],
    '--skeu-key-light': ['#ffffff', '#ffffff66'],
    '--skeu-shade': ['#00000014', '#00000059'],
    '--skeu-cast': ['#0000001f', '#00000080'],

    '--skeu-ground-texture': brick,
    '--skeu-ground-size': '112px 56px',
    '--skeu-sheet-texture': 'none',
    '--skeu-sheet-sheen':
      'radial-gradient(120% 90% at 0 0, light-dark(#00bcd61a, #2ee6f61f), transparent 60%), radial-gradient(120% 90% at 100% 100%, light-dark(#ff2e8a14, #ff4d9d1f), transparent 60%)',
    '--skeu-sheet-depth': '0px',
    '--skeu-sheet-side': ['#00000000', '#00000000'],
    '--skeu-edge': ['#007d9340', '#2ee6f640'],
    '--skeu-score': ['#007d9359', '#2ee6f659'],

    '--skeu-key': ['#ffffff', '#141a20'],
    '--skeu-key-texture': 'none',
    '--skeu-key-sheen': 'none',
    '--skeu-key-sheen-down': 'none',
    '--skeu-travel': '1px',
    '--skeu-knob': ['#ffffff', '#ffe3f0'],
    '--skeu-knob-scale': '1.05',

    '--skeu-well': ['#e6eaed', '#05070a'],
    '--skeu-well-shade': ['#0000002e', '#000000'],
    '--skeu-well-rim': ['#0000001f', '#ffffff1a'],
    '--skeu-groove': '10px',
  },

  tokens: {
    '--color-background-body': ['#dfe1e2', '#141518'],
    '--color-background-surface': ['#f8fafb', '#0c1015'],
    '--color-background-card': ['#f8fafb', '#0c1015'],
    '--color-background-popover': ['#ffffff', '#10151b'],
    '--color-background-muted': ['#e6eaed', '#05070a'],
    '--color-text-primary': ['#13171c', '#f5fbff'],
    '--color-text-secondary': ['#444d57', '#a9b6c2'],
    '--color-accent': ['#c4005f', '#ff5ca8'],
    '--color-on-accent': ['#ffffff', '#2b0014'],
    '--color-text-accent': ['#b00055', '#ff8cc2'],
    '--color-border': ['#007d9333', '#2ee6f633'],
    '--color-border-control': ['#64808a', '#4f8f9c'],
    '--radius-inner': '5px',
    '--radius-element': '10px',
    '--radius-container': '16px',
    '--shadow-low':
      '0 0 0 1px light-dark(#007d9359, #2ee6f6b3), 0 0 10px light-dark(#00bcd640, #2ee6f659), 0 0 44px light-dark(#00bcd640, #2ee6f638)',
    '--shadow-med':
      '0 0 0 1px light-dark(#007d9380, #2ee6f6), 0 0 14px light-dark(#00bcd659, #2ee6f680), 0 0 60px light-dark(#00bcd659, #2ee6f64d)',
    '--shadow-high':
      '0 0 0 1px light-dark(#c4005f80, #ff5ca8), 0 0 18px light-dark(#ff2e8a4d, #ff5ca880), 0 0 90px light-dark(#ff2e8a4d, #ff5ca859)',
  },

  components: {
    heading: {
      base: {
        textShadow:
          '0 0 6px light-dark(transparent, #ff5ca8b3), 0 0 22px light-dark(transparent, #ff5ca880)',
      },
    },
    button: {
      base: {...tube(CYAN, false), [PRESS]: {...tube(CYAN, true), ...struck}},
      'variant:primary': {...lit(PINK, false), [PRESS]: {...lit(PINK, true), ...struck}},
      'variant:destructive': {
        ...lit('var(--color-error)', false),
        [PRESS]: {...lit('var(--color-error)', true), ...struck},
      },
    },
    'toggle-button': {
      base: {
        [OWN]: tube(CYAN, false),
        [OWN + PRESS]: {...tube(CYAN, true), ...struck},
      },
      'isPressed:true': {
        [OWN]: {
          ...lit(CYAN, false),
          transform: 'none',
          backgroundColor: CYAN,
          backgroundImage: 'none',
          color: 'light-dark(#ffffff, #002226)',
        },
        [`${OWN}:hover`]: {...lit(CYAN, true), transform: 'none', backgroundColor: CYAN, backgroundImage: 'none'},
      },
    },
    'segmented-control-item': {selected: tube(PINK, false)},
    'selectable-card': {
      'selected:true': {...tube(PINK, true), transform: 'none'},
    },
    'slider-thumb': {base: lit(PINK, false)},
    switch: {
      checked: {
        boxShadow: `inset 0 0 8px rgb(255 255 255 / 0.5), 0 0 10px ${fade(PINK, 70)}, 0 0 26px ${fade(PINK, 35)}`,
      },
    },
    'checkbox-indicator': {checked: lit(PINK, false)},
    'radio-indicator': {checked: lit(PINK, false)},
    // The core of a tube is nearly white; the colour is in the gas around it.
    'progress-bar-fill': {
      base: {
        backgroundImage:
          'linear-gradient(transparent 15%, rgb(255 255 255 / 0.85) 42% 58%, transparent 85%)',
      },
    },
  },
});

import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {cardstockTheme} from 'astryx-skeumorphic/themes/cardstock';
import {brushedCoarse, brushedFine, screws} from './materials';

const LCD_FONT = '"Share Tech Mono", ui-monospace, Menlo, monospace';
const lcd = {
  // The inner input reads the body font from this token.
  '--font-family-body': LCD_FONT,
  // The display's own backlight, not the lamp, lights the inside of the glass.
  backgroundImage:
    'linear-gradient(light-dark(#ffffff00, #b8ff9c0d), light-dark(#ffffff40, #b8ff9c1f))',
};
const loose = {
  backgroundRepeat: 'repeat',
  backgroundPosition: '0 0',
  backgroundBlendMode: 'normal, hard-light',
};
const lamp = (color: string) => ({
  boxShadow: `inset 0 -1px 1px rgb(0 0 0 / 0.2), 0 0 0 1px rgb(0 0 0 / 0.45), 0 0 8px 1px ${color}`,
});

/** Brushed aluminium by day, black anodised by night. */
export const hifiTheme = defineTheme({
  name: 'hifi',
  extends: cardstockTheme,

  palette: themePalette({
    accent: '#c2370f',
    neutral: '#6c7072',
    recipe: 'astryx-oklch-v2',
  }),

  typography: {
    scale: {base: 15, ratio: 1.18},
    body: {family: 'Barlow', fallbacks: '"DIN Alternate", system-ui, sans-serif'},
    heading: {
      family: 'Barlow',
      fallbacks: '"DIN Alternate", system-ui, sans-serif',
      weight: 'semibold',
    },
    code: {family: 'Share Tech Mono', fallbacks: 'ui-monospace, Menlo, monospace'},
  },
  // Metal parts stop dead.
  motion: {fast: 70, medium: 200, slow: 500, ratio: 0.75},

  localTokens: {
    '--skeu-rim-shade': '57%',
    '--skeu-tint': '12%',
    '--skeu-light': ['#ffffffe6', '#ffffff24'],
    '--skeu-key-light': ['#ffffffb3', '#ffffff40'],
    '--skeu-shade': ['#00000033', '#00000080'],
    '--skeu-cast': ['#0000004d', '#000000a6'],
    '--skeu-side-shade': '45%',

    '--skeu-ground-texture': brushedCoarse,
    '--skeu-sheet-texture': brushedFine,
    '--skeu-sheet-sheen':
      'linear-gradient(105deg, rgb(255 255 255 / 0.14), transparent 30%, rgb(0 0 0 / 0.05) 55%, rgb(255 255 255 / 0.08) 80%, transparent)',
    '--skeu-sheet-depth': '1px',
    '--skeu-sheet-side': ['#7d8285', '#000000'],
    '--skeu-edge': ['#00000040', '#000000a6'],
    '--skeu-score': ['#0000004d', '#000000cc'],

    '--skeu-key': ['#d9dcde', '#3b3f42'],
    '--skeu-key-texture': 'none',
    '--skeu-key-sheen':
      'linear-gradient(rgb(255 255 255 / 0.22), rgb(255 255 255 / 0.02) 50%, rgb(0 0 0 / 0.08))',
    '--skeu-key-sheen-down': 'linear-gradient(rgb(0 0 0 / 0.2), rgb(0 0 0 / 0.02))',
    '--skeu-travel': '3px',
    '--skeu-knob': ['#e4e6e7', '#a9aeb1'],
    '--skeu-knob-scale': '1.2',

    '--skeu-well': ['#bbbfc1', '#0d0e0f'],
    '--skeu-well-shade': ['#00000073', '#000000'],
    '--skeu-well-rim': ['#0000004d', '#000000'],
    '--skeu-groove': '8px',
  },

  tokens: {
    '--shadow-low':
      '0 2px 2px light-dark(#4a40351f, #00000059), 0 5px 10px light-dark(#4a40352e, #00000066)',
    '--shadow-med':
      '0 3px 3px light-dark(#4a40351a, #00000059), 0 12px 22px light-dark(#4a403540, #00000080)',
    '--shadow-high':
      '0 6px 8px light-dark(#4a403526, #00000066), 0 28px 56px light-dark(#4a403559, #000000a6)',
    '--color-background-body': ['#b9bbbc', '#151617'],
    '--color-background-surface': ['#dfe1e2', '#292c2e'],
    '--color-background-card': ['#d6d9db', '#292c2e'],
    '--color-background-popover': ['#e4e6e7', '#323537'],
    '--color-background-muted': ['#bbbfc1', '#0d0e0f'],
    '--color-text-primary': ['#131516', '#eceeef'],
    '--color-text-secondary': ['#3b4043', '#b0b5b8'],
    '--color-accent': ['#b5330e', '#ff7a4a'],
    '--color-on-accent': ['#ffffff', '#260a01'],
    '--color-text-accent': ['#942707', '#ff9168'],
    '--color-on-warning-muted': ['#453100', '#ffd65c'],
    '--color-text-yellow': ['#453100', '#ffe08a'],
    '--color-border': ['#00000033', '#00000080'],
    '--color-border-control': ['#5f6568', '#767c80'],
    '--radius-inner': '2px',
    '--radius-element': '4px',
    '--radius-container': '6px',
  },

  components: {
    // A faceplate: screwed down at the corners.
    card: {
      base: {
        padding: 'var(--spacing-6)',
        backgroundImage: `${screws}, var(--skeu-sheet-sheen), var(--skeu-sheet-texture)`,
        backgroundBlendMode: 'normal, normal, normal, normal, normal, hard-light',
        backgroundRepeat: 'no-repeat, no-repeat, no-repeat, no-repeat, repeat, repeat',
        backgroundPosition:
          'left 7px top 7px, right 7px top 7px, left 7px bottom 7px, right 7px bottom 7px, 0 0, 0 0',
      },
      'variant:transparent': {backgroundImage: 'none'},
      'variant:muted': {backgroundImage: 'none'},
    },
    // Only plain cards are screwed down; ones that move are not.
    'clickable-card': {base: loose},
    'selectable-card': {base: loose},
    // Fields are backlit displays.
    'text-input': {base: {...lcd, backgroundColor: 'light-dark(#c3cfae, #10190f)'}},
    'text-area': {base: {...lcd, backgroundColor: 'light-dark(#c3cfae, #10190f)'}},
    'number-input': {base: {...lcd, backgroundColor: 'light-dark(#c3cfae, #10190f)'}},
    // Fader cap.
    'slider-thumb': {
      base: {
        borderRadius: '3px',
        backgroundImage:
          'linear-gradient(90deg, transparent 44%, var(--color-accent) 44% 56%, transparent 56%), var(--skeu-key-sheen)',
        backgroundBlendMode: 'normal, normal',
      },
      'orientation:vertical': {
        backgroundImage:
          'linear-gradient(transparent 44%, var(--color-accent) 44% 56%, transparent 56%), var(--skeu-key-sheen)',
      },
    },
    // A latched button lights its lamp.
    'toggle-button': {
      'isPressed:true': {
        textShadow: '0 0 8px light-dark(transparent, var(--color-accent))',
      },
    },
    'status-dot': {
      'variant:success': lamp('var(--color-success)'),
      'variant:warning': lamp('var(--color-warning)'),
      'variant:error': lamp('var(--color-error)'),
      'variant:accent': lamp('var(--color-accent)'),
    },
    // An LED ladder: the gaps are cut from the fill.
    'progress-bar-fill': {
      base: {
        backgroundImage:
          'repeating-linear-gradient(90deg, transparent 0 6px, rgb(0 0 0 / 0.55) 6px 8px), linear-gradient(rgb(255 255 255 / 0.35), transparent)',
      },
    },
  },
});

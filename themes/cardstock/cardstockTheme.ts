import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {felt, paper} from './materials';
import {physicalComponents} from './physics';

/**
 * Heavy cotton cards on a wool felt desk.
 *
 * This is also the base the other themes extend: it holds the shared physics,
 * and `localTokens` is the full list of what a material can change.
 */
export const cardstockTheme = defineTheme({
  name: 'cardstock',

  palette: themePalette({
    accent: '#24489c',
    neutral: '#69707a',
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
    '--skeu-cast': ['#1a243326', '#00000073'],
    '--skeu-side-shade': '30%',

    // Ground and sheets.
    '--skeu-ground-texture': felt,
    '--skeu-ground-size': 'auto',
    '--skeu-sheet-texture': paper,
    '--skeu-sheet-sheen': 'none',
    '--skeu-sheet-depth': '2px',
    '--skeu-sheet-side': ['#cfccc3', '#14171b'],
    '--skeu-edge': ['#2b34401f', '#00000066'],
    '--skeu-score': ['#2b344038', '#00000099'],

    // Keys and knobs.
    '--skeu-key': ['#f4f2ec', '#454c55'],
    // Smooth, so keys read as pressed board against the toothy sheet.
    '--skeu-key-texture': 'none',
    '--skeu-key-sheen': 'linear-gradient(rgb(255 255 255 / 0.16), rgb(0 0 0 / 0.05))',
    '--skeu-key-sheen-down': 'linear-gradient(rgb(0 0 0 / 0.14), rgb(0 0 0 / 0.04))',
    '--skeu-travel': '3px',
    '--skeu-knob': ['#fbfaf5', '#c9ced6'],
    '--skeu-knob-scale': '1.1',

    // Wells and grooves.
    '--skeu-well': ['#eae8e1', '#1b1f24'],
    '--skeu-well-shade': ['#2b344047', '#000000a6'],
    '--skeu-well-rim': ['#2b34402e', '#00000080'],
    '--skeu-groove': '10px',
  },

  tokens: {
    '--color-background-body': ['#b4c0cb', '#1c2228'],
    '--color-background-surface': ['#fbfaf5', '#2d333a'],
    '--color-background-card': ['#fbfaf5', '#2d333a'],
    '--color-background-popover': ['#fdfcf9', '#363d45'],
    '--color-background-muted': ['#eae8e1', '#1b1f24'],
    '--color-text-primary': ['#1c2430', '#f1efe9'],
    '--color-text-secondary': ['#47505d', '#b7bec8'],
    '--color-accent': ['#24489c', '#8fb0ff'],
    '--color-on-accent': ['#ffffff', '#0d1a38'],
    '--color-text-accent': ['#24489c', '#a5bfff'],
    // Darker than the palette's, to hold 4.5:1 over grain and sheen.
    '--color-on-warning-muted': ['#543c00', '#ffd65c'],
    '--color-text-yellow': ['#543c00', '#ffe08a'],
    '--color-border': ['#2b34401f', '#00000040'],
    '--color-border-control': ['#7b838f', '#7f8a97'],

    '--radius-inner': '4px',
    '--radius-element': '7px',
    '--radius-container': '10px',

    '--shadow-low':
      '0 2px 2px light-dark(#1a24331f, #00000059), 0 5px 10px light-dark(#1a24332e, #00000066)',
    '--shadow-med':
      '0 3px 3px light-dark(#1a24331a, #00000059), 0 12px 22px light-dark(#1a243340, #00000080)',
    '--shadow-high':
      '0 6px 8px light-dark(#1a243326, #00000066), 0 28px 56px light-dark(#1a243359, #000000a6)',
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
          tokens: {'--color-border': ['#1c2430', '#f1efe9']},
        },
      },
    ],
  },
});

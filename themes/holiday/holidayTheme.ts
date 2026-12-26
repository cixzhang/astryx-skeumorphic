import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {cardstockTheme} from 'astryx-skeumorphic/themes/cardstock';

// `extends` replaces a nested state block whole when the key matches, so these
// spell the same state differently and add to the base's block instead.
const PRESS = ':where(*):active:where(:not(:disabled,[aria-disabled="true"]))';
const OWN = ':is(.astryx-button)';

/**
 * The scene paints ribbon, glass and snow. What follows is the same family in
 * plain CSS, for the parts it leaves alone and for browsers without WebGL.
 */
const SATIN_ACROSS =
  'linear-gradient(90deg, #00000040, transparent 12% 24%, #ffffff3d 38%, transparent 58% 86%, #00000038)';
const SATIN_ALONG =
  'linear-gradient(#ffffff24, #ffffff4d 28%, transparent 52% 80%, #00000038)';
const GLASS = [
  'radial-gradient(circle at 33% 29%, #fffdf6, #fffdf6 9%, transparent 20%)',
  'radial-gradient(circle at 60% 92%, #ffffff66, transparent 34%)',
  'radial-gradient(circle at 42% 36%, transparent 34%, #00000059 74%, #00000026)',
].join(', ');

/** A thick box: its lit fold, its side, and the shade it throws. */
const boxed = (deep: number) => [
  'inset 0 1px 0 light-dark(#ffffffd9, #ffffff1c)',
  `0 ${deep}px 0 light-dark(#c9c1b3, #0b1712)`,
  `0 ${deep + 1}px 3px light-dark(#26405a5c, #000000a6)`,
  `${deep / 2}px ${deep * 2}px ${deep * 3}px light-dark(#26405a33, #00000073)`,
].join(', ');

/**
 * Pushed all the way in, and let go with a little spring. Words change colour
 * at once: easing them leaves them unread for a moment when the room goes dark.
 */
const firm = {
  fontWeight: 'var(--font-weight-semibold)',
  transitionProperty: 'transform, box-shadow, background-color, opacity',
  transitionDuration: '210ms, 160ms, 160ms, 160ms',
  transitionTimingFunction: 'cubic-bezier(0.3, 1.45, 0.5, 1), ease-out, ease-out, ease-out',
};
const pushed = {transitionDuration: '60ms', transitionTimingFunction: 'cubic-bezier(0.2, 0.7, 0.4, 1)'};

/**
 * A clear lane down the end side of a parcel, for the ribbon that goes round
 * it. The scene reads the lane; without a scene, a flat band fills it.
 */
const LANE = 'clamp(29px, 4vw + 13px, 58px)';
const BAND = `max(14px, ${LANE} * 0.4)`;
const tied = (image: string) => ({
  '--skeu-ribbon-lane': '1',
  paddingInlineEnd: LANE,
  backgroundImage: image,
  backgroundSize: `${BAND} 100%`,
  backgroundPosition: `calc(100% - (${LANE} - ${BAND}) / 2) 0`,
  backgroundRepeat: 'no-repeat',
  backgroundBlendMode: 'normal',
});
const FLAT_BAND = `${SATIN_ACROSS}, linear-gradient(var(--skeu-satin), var(--skeu-satin))`;

/** Coloured cards are other papers from the same shop, all with light words. */
const PAPERS: Record<string, string> = {
  yellow: '#77603a', orange: '#8a5233', red: '#74303a', pink: '#74363f', purple: '#544a68',
  blue: '#3c5562', cyan: '#2f5f66', teal: '#2a5d54', green: '#2b5743', gray: '#4f5658',
};
const LIGHT_WORDS = '#f4eddf';

/** Evergreen paper: every card at night, and one in a pair by day. */
const EVERGREEN = {
  colorScheme: 'dark',
  color: LIGHT_WORDS,
  backgroundColor: '#1f3d30',
  '--color-background-card': '#1f3d30',
  '--color-text-primary': LIGHT_WORDS,
  '--color-text-secondary': '#c3cec4',
  '--color-text-disabled': '#6f8a7c',
  '--color-text-accent': '#ecd09a',
  '--color-accent': '#cfa860',
  '--color-on-accent': '#241a06',
  '--color-icon-secondary': '#a9b8ad',
  '--focus-outline-color': '#e3c386',
  '--color-border': '#00000047',
  '--color-border-control': '#3d5c4c',
  '--skeu-key': '#355a49',
  '--skeu-well': '#11231b',
  '--skeu-light': '#ffffff17',
  '--skeu-edge': '#0000004d',
  '--skeu-score': '#0000008c',
};

/** Small labels are slips of tinted paper: pale by day, deep by night. */
const SLIPS: Record<string, [string, string]> = {
  yellow: ['#f0e2bd', '#54431f'], orange: ['#f2dcc6', '#583a25'], red: ['#f0d5d3', '#5a2a2f'],
  pink: ['#f1d8d8', '#56313a'], purple: ['#e3dcea', '#423a54'], blue: ['#d8e3ea', '#2a4354'],
  cyan: ['#d5e6e7', '#254a50'], teal: ['#d3e6de', '#214a42'], green: ['#d9e6d5', '#294c35'],
  gray: ['#e4e2dc', '#3c4742'],
};
const INKS: Record<string, [string, string]> = {
  yellow: ['#59430f', '#f3dca4'], orange: ['#6a3a1a', '#f3cdae'], red: ['#74232c', '#f4c4c2'],
  pink: ['#6f2f3c', '#f3c7cb'], purple: ['#483a63', '#ddd2ee'], blue: ['#234a63', '#c4dcea'],
  cyan: ['#1d4f57', '#bfe0e4'], teal: ['#1b4f44', '#bce2d5'], green: ['#26502f', '#c7e4c6'],
};
const FLOATING = [
  'popover', 'hover-card', 'dropdown-menu', 'context-menu', 'selector-popup',
  'multi-selector-popup', 'complex-selector-popup', 'typeahead-popup',
];

/** Gifts in matte paper and satin ribbon, on snow by day and by lamplight at night. */
export const holidayTheme = defineTheme({
  name: 'holiday',
  extends: cardstockTheme,

  palette: themePalette({
    accent: '#1f4d3a',
    neutral: '#6d7570',
    danger: '#8f2a35',
    recipe: 'astryx-oklch-v2',
  }),

  typography: {
    scale: {base: 15, ratio: 1.23},
    body: {family: 'Figtree', fallbacks: 'system-ui, -apple-system, "Segoe UI", sans-serif'},
    heading: {family: 'Playfair Display', fallbacks: '"Didot", Georgia, serif', weight: 'semibold'},
  },
  motion: {fast: 120, medium: 280, slow: 700, ratio: 0.75},

  localTokens: {
    // One dye lot for every ribbon.
    '--skeu-satin': ['#8d2532', '#7d232e'],

    '--skeu-light': ['#ffffffb3', '#ffffff17'],
    '--skeu-key-light': ['#ffffff8c', '#ffffff33'],
    '--skeu-shade': ['#1f33471f', '#00000059'],
    '--skeu-cast': ['#26405a40', '#00000080'],
    '--skeu-side-shade': '26%',
    '--skeu-rim-shade': '8%',
    '--skeu-tint': '12%',
    '--skeu-ground-texture': 'none',
    '--skeu-sheet-depth': '6px',
    '--skeu-sheet-side': ['#c9c1b3', '#0b1712'],
    '--skeu-edge': ['#3a3a321a', '#0000004d'],
    '--skeu-score': ['#3a3a3226', '#0000008c'],

    '--skeu-key': ['#efe5d3', '#355a49'],
    '--skeu-key-texture': 'none',
    '--skeu-key-sheen': 'none',
    '--skeu-key-sheen-down': 'linear-gradient(rgb(0 0 0 / 0.16), rgb(0 0 0 / 0.04))',
    '--skeu-travel': '4px',
    // Gilded glass.
    '--skeu-knob': ['#d9b46c', '#d6ab5c'],
    '--skeu-knob-scale': '1.3',

    '--skeu-well': ['#e8dfd0', '#11231b'],
    '--skeu-well-shade': ['#3a32264d', '#000000a6'],
    '--skeu-well-rim': ['#3a32261f', '#00000059'],
    '--skeu-groove': '12px',
  },

  tokens: {
    '--color-background-body': ['#e6e9ec', '#0f1a17'],
    '--color-background-surface': ['#f7f1e6', '#1f3d30'],
    '--color-background-card': ['#f7f1e6', '#1f3d30'],
    '--color-background-popover': ['#fbf7ef', '#264838'],
    '--color-background-muted': ['#d6dce1', '#0c1613'],
    '--color-background-inverted': ['#1f4d3a', '#e9dfcb'],
    '--color-text-primary': ['#22302a', '#f4eddf'],
    '--color-text-secondary': ['#4d5a55', '#c3cec4'],
    '--color-text-disabled': ['#8f938c', '#6f8a7c'],
    '--color-accent': ['#1f4d3a', '#cfa860'],
    '--color-on-accent': ['#fbf6ea', '#241a06'],
    '--color-text-accent': ['#1f4d3a', '#ecd09a'],
    '--color-accent-muted': ['#dde3d8', '#35513f'],
    '--color-icon-accent': ['#1f4d3a', '#e3c386'],
    '--color-icon-secondary': ['#5d6a64', '#a9b8ad'],
    '--focus-outline-color': ['#1f4d3a', '#e3c386'],
    '--color-error': ['#8f2a35', '#a33a44'],
    '--color-on-error': ['#fff5ee', '#fff5ee'],
    '--color-warning-muted': ['#efdfb6', '#544220'],
    '--color-on-warning-muted': ['#523d0c', '#f5dea6'],
    ...Object.fromEntries(Object.entries(SLIPS).map(([hue, pair]) => [`--color-background-${hue}`, pair])),
    ...Object.fromEntries(Object.entries(INKS).map(([hue, pair]) => [`--color-text-${hue}`, pair])),
    '--color-border': ['#3a3a321f', '#00000047'],
    '--color-border-control': ['#c9bfac', '#3d5c4c'],
    '--color-border-emphasized': ['#c9bfac', '#4a6a59'],

    '--radius-inner': '5px',
    '--radius-element': '8px',
    '--radius-container': '11px',
    '--radius-chat': '14px',

    '--shadow-low': '0 1px 2px light-dark(#26405a40, #00000073), 2px 4px 8px light-dark(#26405a26, #0000004d)',
    '--shadow-med': '0 2px 3px light-dark(#26405a40, #00000073), 4px 10px 20px light-dark(#26405a33, #00000073)',
    '--shadow-high': '0 3px 5px light-dark(#26405a40, #00000080), 10px 26px 54px light-dark(#26405a4d, #000000a6)',
  },

  components: {
    // The scene's ground runs to the foot of the window, past short content.
    'layout-content': {base: {':has(> [data-skeu-scene])': {overflowClipMargin: '100vh'}}},

    heading: {
      base: {letterSpacing: '0.002em'},
      'level:1': {fontWeight: '600'},
    },

    card: {
      base: {padding: 'clamp(16px, 1vw + 12px, 20px)', boxShadow: boxed(6)},
      // The first parcel in a group is the one that is tied.
      'variant:default': {
        ':is(.astryx-grid > :first-child)': tied(FLAT_BAND),
        // And the one beside it is wrapped in the other paper.
        ':is(.astryx-grid > :nth-child(2))': EVERGREEN,
      },
      ...Object.fromEntries(Object.entries(PAPERS).map(([name, paper]) => [`variant:${name}`, {
        ':is(.astryx-card)': {
          backgroundColor: paper,
          color: LIGHT_WORDS,
          '--color-text-primary': LIGHT_WORDS,
          '--color-text-secondary': '#ece3d2',
        },
      }])),
      'variant:muted': {'--skeu-well': 'var(--color-background-muted)', boxShadow: 'inset 1px 3px 7px var(--skeu-well-shade), 0 1px 0 var(--skeu-light)'},
      'variant:transparent': {boxShadow: 'none'},
    },
    // Choosing one ties it up.
    'selectable-card': {
      base: {':is(.astryx-card)': {'--skeu-ribbon-lane': '1', paddingInlineEnd: LANE}, boxShadow: boxed(6)},
      'selected:true': {':is(.astryx-card)': tied(FLAT_BAND), boxShadow: boxed(6), transform: 'none'},
    },
    dialog: {base: {borderColor: 'transparent', boxShadow: `${boxed(7)}, var(--shadow-high)`, '::backdrop': {backgroundColor: 'light-dark(#2c40524d, #060b09a6)'}}},
    ...Object.fromEntries(FLOATING.map(name => [name, {base: {borderColor: 'transparent', boxShadow: boxed(3)}}])),
    toast: {base: {backgroundImage: 'none', boxShadow: `inset 0 1px 0 #ffffff26, 0 3px 0 light-dark(#12301f, #a99c82), var(--shadow-high)`}},
    tooltip: {base: {backgroundImage: 'none', boxShadow: 'var(--shadow-med)'}},

    button: {base: {...firm, [PRESS]: pushed}},
    'toggle-button': {
      base: {[OWN]: firm, [OWN + PRESS]: pushed},
      // Latched: it stays pushed in.
      'isPressed:true': {
        [OWN]: {'--skeu-face': 'var(--color-accent)', backgroundColor: 'var(--skeu-face)', color: 'var(--color-on-accent)'},
        [`${OWN}:hover`]: {'--skeu-face': 'var(--color-accent)', backgroundColor: 'var(--skeu-face)'},
      },
    },

    'segmented-control-item': {base: {transitionProperty: 'background-color, box-shadow'}},
    'calendar-day': {base: {transitionProperty: 'background-color'}},

    'slider-thumb': {base: {backgroundImage: GLASS, backgroundBlendMode: 'normal'}},
    'switch-thumb': {base: {backgroundImage: GLASS, backgroundBlendMode: 'normal'}},
    switch: {checked: {backgroundColor: 'var(--skeu-satin)', backgroundImage: SATIN_ALONG}},
    'progress-bar-fill': {base: {backgroundColor: 'var(--skeu-satin)', backgroundImage: SATIN_ALONG, boxShadow: 'none'}},
    // In the scene a chosen radio is a bauble sitting in its socket.
    'radio-indicator-dot': {base: {':is([data-skeu-lit] > *)': {visibility: 'hidden'}}},

    // The open tab is marked with a length of the same ribbon.
    'tab-list': {base: {backgroundImage: 'linear-gradient(var(--skeu-score), var(--skeu-score)), linear-gradient(var(--skeu-light), var(--skeu-light))', backgroundPosition: '0 calc(100% - 1px), 0 100%'}},
    tab: {base: {transitionProperty: 'none'}, selected: {backgroundColor: 'transparent', backgroundImage: 'none', boxShadow: 'none'}},
    'tab-indicator': {
      base: {
        height: '5px',
        borderRadius: '1px',
        backgroundColor: 'var(--skeu-satin)',
        backgroundImage: SATIN_ALONG,
        boxShadow: '0 1px 2px var(--skeu-cast)',
      },
    },

    // Printed slips: flat, with no edge of their own.
    badge: {base: {backgroundImage: 'none', borderColor: 'transparent', boxShadow: 'none'}},
    token: {
      base: {backgroundImage: 'none', borderColor: 'transparent', boxShadow: 'none'},
      'color:default': {backgroundColor: 'var(--color-background-gray)'},
    },
    'status-dot': {
      base: {backgroundImage: 'radial-gradient(circle at 34% 30%, #ffffffb3, transparent 42%)', boxShadow: '0 1px 1.5px var(--skeu-cast)'},
      'variant:error': {backgroundColor: 'light-dark(#a02b38, #d9616a)'},
    },
    // Paper discs with a thin brass rim.
    ...Object.fromEntries(['avatar-fallback', 'avatar-group-overflow'].map(name => [name, {
      base: {
        borderRadius: name === 'avatar-fallback' ? 'inherit' : '50%',
        backgroundClip: 'padding-box',
        backgroundColor: 'light-dark(#f3ead9, #2d5041)',
        backgroundImage: 'none',
        color: 'light-dark(#3c4a43, #f0e6d2)',
        boxShadow: 'inset 0 0 0 1.5px light-dark(#b79a62, #a8894f), inset 0 0 0 2px #00000014',
      },
    }])),

    // Notes on the same paper: ivory for them, a little sage for you.
    'chat-message-bubble': {
      'variant:filled': {
        backgroundColor: 'light-dark(#fbf7ef, #223f33)',
        backgroundImage: 'none',
        boxShadow: 'inset 0 1px 0 var(--skeu-light), var(--shadow-low)',
      },
      'variant:filled+sender:user': {
        backgroundColor: 'light-dark(#d5e0d3, #33594a)',
      },
    },
    // Its edge is the dent, so the dashes move in, like a stitched line.
    'file-input': {'mode:dropzone': {borderColor: 'transparent', outline: '1px dashed light-dark(#8f9aa3, #4a6357)', outlineOffset: '-8px'}},
    'chat-composer': {base: {boxShadow: 'inset 0 1px 0 var(--skeu-light), var(--shadow-low)'}},

    'step-bar': {
      base: {
        height: '8px',
        marginBlockEnd: '4px',
        borderRadius: '999px',
        backgroundColor: 'light-dark(#ccd5dc, #0a1411)',
        boxShadow: 'inset 0 1px 3px var(--skeu-well-shade), 0 1px 0 var(--skeu-light)',
        '::before': {backgroundColor: 'var(--skeu-satin)', backgroundImage: SATIN_ALONG},
      },
    },
    // The days away: a length of ribbon with a box at each end.
    'calendar-range': {
      base: {backgroundColor: 'light-dark(#ecd6d2, #4b2c30)', backgroundImage: 'linear-gradient(#ffffff2e, transparent 40% 80%, #0000000f)'},
    },
  },
});

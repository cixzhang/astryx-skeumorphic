import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {defineSyntaxTheme} from '@astryxdesign/core/theme/syntax';
import {cardstockTheme} from 'astryx-skeuomorphic/themes/cardstock/base';

/**
 * Five plastics: milk for the bodies, grape to lead, marigold for what you
 * slide, tomato for what you cannot undo, on a mat of plain oat.
 */
const MILK: [light: string, dark: string] = ['#f7f3ec', '#3b3638'];
const GRAPE: [light: string, dark: string] = ['#6b4e9b', '#7c60b4'];
const MARIGOLD: [light: string, dark: string] = ['#f0b13c', '#d39a35'];
const TOMATO: [light: string, dark: string] = ['#c2432f', '#b8483a'];

/** A window's broad glow on a rolled top edge, and light coming through below. */
const satin = 'inset 0 1px 1px light-dark(#ffffffb3, #ffffff2e), inset 0 3px 5px light-dark(#ffffff4d, #ffffff12), inset 0 -3px 5px light-dark(#ffffff26, #ffffff0a)';
/** The CSS stand-in for a key in its socket, for dialogs and menus. */
const side = 'color-mix(in oklab, var(--skeu-face), light-dark(#3a2a30, #0d0b10) var(--skeu-side-shade))';
const turn = 'color-mix(in oklab, var(--skeu-face), light-dark(#3a2a30, #0d0b10) 11%)';
const cap = (up: number) =>
  `${satin}, 0 ${up * 0.4}px 0.5px ${turn}, 0 ${up}px 0 ${side}, 0 ${up}px 0 1.5px light-dark(#6e5f594d, #00000073), 0 ${up + 3}px 7px var(--skeu-cast)`;

// `extends` replaces a nested state block whole when the key matches, so these
// spell the same state differently and add to the base's block instead.
const PRESS = ':is(:active,[data-astryx-press="on"]):where(:not(:disabled,[aria-disabled="true"]))';
const OFF = ':is([aria-disabled="true"],:disabled)';
const OWN = ':is(.astryx-button)';
/** Up a little too far, then home. */
const SPRING = 'linear(0, 0.32 14%, 0.82 28%, 1.14 42%, 1.2 50%, 1.1 64%, 0.98 80%, 0.97 88%, 1)';
const down = {boxShadow: cap(0), transform: 'translateY(5px)', transitionDuration: '70ms', transitionTimingFunction: 'ease-out'};
/** The cap moves out from under a finger on its top edge; this still catches it. */
const CATCH = {content: '""', position: 'absolute', inset: '-5px 0 0'};
const keyFace = {
  boxShadow: cap(5),
  scale: '1',
  transitionProperty: 'transform, box-shadow, background-color, color, opacity',
  transitionDuration: '320ms, 320ms, 120ms, 120ms, 120ms',
  transitionTimingFunction: `${SPRING}, ease-out, ease-out, ease-out, ease-out`,
  fontWeight: 'var(--font-weight-bold)',
};
const key = {...keyFace, '::after': CATCH};

/**
 * What opens above the page: one thick moulding with a rolled rim, a floor set
 * just below it, a wall you can see, and its own shadow. It is all CSS, so a
 * layer is whole in its first frame. The rim is an inset ring, which keeps its
 * corners concentric with the outer ones.
 */
const RIM = 5;
const rim = (face: string) =>
  `inset 0 1px 1px light-dark(#ffffffe6, #ffffff2e), inset 0 -2px 3px light-dark(#4a343a14, #0000002e), inset 0 0 0 ${RIM}px ${face}, ` +
  `inset 0 1px 0 ${RIM}px light-dark(#4a343a17, #00000047), inset 0 3px 6px ${RIM - 1}px light-dark(#4a343a1a, #00000040)`;
const moulded = (wall: number, shadow: string, face = 'var(--color-background-popover)') =>
  `${rim(face)}, 0 ${wall}px 0 var(--skeu-sheet-side), ${shadow}`;
const FLOATING = `0 ${RIM + 2}px 4px var(--skeu-cast), var(--shadow-med)`;

/** Room between a tray's edge and its rows: the rim and a little air. */
const TRAY_GAP = 7;
const ROW = 'var(--radius-inner)';
const tray = {
  borderRadius: `calc(${ROW} + ${TRAY_GAP}px)`,
  backgroundColor: 'var(--skeu-tray)',
  boxShadow: moulded(4, FLOATING),
};
/** A row lies flat in the tray, comes up as a cap and goes down when pressed. */
const raised = {
  backgroundColor: 'var(--skeu-key)',
  boxShadow: `inset 0 1px 1px light-dark(#ffffffb3, #ffffff2e), 0 1px 0 var(--skeu-sheet-side), 0 2px 3px var(--skeu-cast)`,
};
const LIFTED = ':is(:hover,:focus,[data-highlighted]):where(:not([aria-disabled="true"]))';
const row = {
  borderRadius: ROW,
  [LIFTED]: raised,
  [`:is(:active,[data-astryx-press="on"]):where(:not([aria-disabled="true"]))`]: {
    backgroundColor: 'var(--skeu-well)',
    boxShadow: 'inset 0 2px 4px var(--skeu-well-shade), 0 1px 0 var(--skeu-light)',
    transform: 'translateY(1px)',
  },
};

/** Thick satin plastic. Keys sit in snug sockets and knobs run in channels. */
export const toyboxTheme = defineTheme({
  name: 'toybox',
  extends: cardstockTheme,

  palette: themePalette({
    accent: '#6b4e9b',
    neutral: '#7a726d',
    danger: '#c2432f',
    recipe: 'astryx-oklch-v2',
  }),

  typography: {
    scale: {base: 15, ratio: 1.22},
    body: {family: 'Nunito', fallbacks: 'ui-rounded, system-ui, sans-serif', weight: 'medium'},
    heading: {family: 'Nunito', fallbacks: 'ui-rounded, system-ui, sans-serif', weight: 'bold'},
  },
  motion: {fast: 130, medium: 320, slow: 800, ratio: 0.75},

  // Four inks for code, on a well. The rest is in the theme's text colours.
  syntax: defineSyntaxTheme({
    name: 'toybox',
    tokens: {
      keyword: ['#5f4490', '#c9b3ef'],
      tag: ['#5f4490', '#c9b3ef'],
      string: ['#2b5a3b', '#a5d6ae'],
      number: ['#8c3c0e', '#f4b183'],
      constant: ['#8c3c0e', '#f4b183'],
      function: ['#235280', '#a5cbf0'],
      type: ['#235280', '#a5cbf0'],
      attribute: ['#235280', '#a5cbf0'],
      variable: 'var(--color-text-primary)',
      property: 'var(--color-text-primary)',
      operator: 'var(--color-text-secondary)',
      punctuation: 'var(--color-text-secondary)',
      comment: 'var(--color-text-secondary)',
      background: 'var(--skeu-well)',
    },
  }),

  localTokens: {
    '--skeu-rim-shade': '0%',
    '--skeu-side-shade': '26%',
    '--skeu-tint': '21%',
    '--skeu-light': ['#ffffffcc', '#ffffff14'],
    '--skeu-key-light': ['#ffffff99', '#ffffff2e'],
    '--skeu-shade': ['#4a343a1f', '#00000040'],
    '--skeu-cast': ['#4a343a33', '#00000066'],

    '--skeu-ground-texture': 'none',
    '--skeu-ground-size': 'auto',
    '--skeu-sheet-texture': 'none',
    '--skeu-sheet-sheen': 'none',
    '--skeu-sheet-depth': '5px',
    '--skeu-sheet-side': ['#d5cbc0', '#272325'],
    '--skeu-edge': ['#4a343a14', '#00000040'],
    '--skeu-score': ['#4a343a24', '#00000066'],

    '--skeu-key': ['#fffdf8', '#575053'],
    '--skeu-key-texture': 'none',
    '--skeu-key-sheen': 'none',
    '--skeu-key-sheen-down': 'none',
    '--skeu-travel': '5px',
    '--skeu-knob': MARIGOLD,
    '--skeu-knob-scale': '1.35',

    '--skeu-well': ['#e6dfd4', '#2a2628'],
    '--skeu-well-shade': ['#4a343a3d', '#00000080'],
    '--skeu-well-rim': ['#4a343a0f', '#00000033'],
    '--skeu-groove': '14px',
    /** The floor of a menu. */
    '--skeu-tray': ['#efe9dd', '#3a3538'],
    /** The wall of a toast or tooltip. */
    '--skeu-dark-side': ['#32263f', '#372c49'],
  },

  tokens: {
    '--font-weight-normal': '500',
    '--color-background-body': ['#d8d2c7', '#282425'],
    '--color-background-surface': MILK,
    '--color-background-card': MILK,
    '--color-background-popover': ['#fbf8f2', '#454043'],
    '--color-background-inverted': ['#4a3a5c', '#5a4a73'],
    // The room dims around a dialog; it does not turn blue.
    '--color-overlay': ['#40353a80', '#0f0c0db3'],
    '--color-background-muted': ['#cfc8bc', '#201d1e'],
    '--color-text-primary': ['#33292f', '#f3eee8'],
    '--color-text-secondary': ['#574a4f', '#c6bfc2'],
    '--color-text-disabled': ['#9a9090', '#7a7480'],
    '--color-accent': GRAPE,
    '--color-on-accent': ['#ffffff', '#ffffff'],
    '--color-text-accent': ['#5a3d8a', '#d3c0f5'],
    '--color-icon-accent': ['#5a3d8a', '#d3c0f5'],
    '--color-accent-muted': ['#ddd3e8', '#4a4160'],
    '--focus-outline-color': ['#5a3d8a', '#d3c0f5'],
    '--color-error': TOMATO,
    '--color-on-error': ['#ffffff', '#ffffff'],
    '--color-border': ['#4a343a14', '#ffffff12'],
    '--color-border-control': ['#a89d97', '#6d6775'],
    '--radius-inner': '9px',
    '--radius-element': '13px',
    // A key's radius plus the card's padding, so corners share a centre.
    '--radius-container': '26px',
    '--shadow-low':
      '0 1px 2px light-dark(#4a343a1f, #00000059), 1px 7px 10px light-dark(#4a343a29, #00000059)',
    '--shadow-med':
      '0 2px 3px light-dark(#4a343a1f, #00000059), 2px 12px 20px light-dark(#4a343a33, #00000073)',
    '--shadow-high':
      '0 4px 8px light-dark(#4a343a1f, #00000059), 4px 26px 50px light-dark(#4a343a4d, #00000099)',
  },

  components: {
    // Room for a key's near wall, clear of the card's own rolled edge.
    card: {base: {paddingBlockEnd: 'calc(var(--spacing-4) + 6px)'}},
    dialog: {
      base: {
        paddingBlockEnd: 'calc(var(--spacing-4) + 6px)',
        boxShadow: moulded(6, 'var(--shadow-high)', 'var(--color-background-surface)'),
      },
    },
    // The panel inside paints its own flat colour, which would hide the rim.
    drawer: {
      base: {':is(*) > *': {backgroundColor: 'transparent'}},
      'side:end': {
        borderStartStartRadius: 'var(--radius-container)',
        borderEndStartRadius: 'var(--radius-container)',
        boxShadow: `${rim('var(--color-background-surface)')}, -5px 0 0 var(--skeu-sheet-side), var(--shadow-high)`,
      },
      'side:start': {
        borderStartEndRadius: 'var(--radius-container)',
        borderEndEndRadius: 'var(--radius-container)',
        boxShadow: `${rim('var(--color-background-surface)')}, 5px 0 0 var(--skeu-sheet-side), var(--shadow-high)`,
      },
    },
    'bottom-sheet': {
      base: {
        ':is(*) > *': {backgroundColor: 'transparent'},
        boxShadow: moulded(0, 'var(--shadow-high)', 'var(--color-background-surface)'),
      },
    },
    // A dent for the thumb.
    'bottom-sheet-handle': {
      base: {'::before': {height: '6px', backgroundColor: 'var(--skeu-well)', boxShadow: 'inset 0 1px 3px var(--skeu-well-shade), 0 1px 0 var(--skeu-light)'}},
    },
    popover: {
      base: {
        boxShadow: moulded(4, FLOATING),
        // The menu's rows are in a frame of their own; this is the box painted around it.
        ':has(> .astryx-dropdown-menu)': tray,
      },
    },
    'hover-card': {base: {borderRadius: '20px', boxShadow: moulded(4, FLOATING, 'var(--color-background-surface)')}},
    'dropdown-menu': {'presentation:popover': {borderRadius: tray.borderRadius, padding: `${TRAY_GAP}px`, boxShadow: 'none'}},
    'context-menu': {base: {...tray, padding: `${TRAY_GAP}px`}},
    // Core pads these lists itself, so the tray adds only what is missing.
    'selector-popup': {base: {...tray, padding: '3px 2px'}},
    'multi-selector-popup': {base: {...tray, padding: '3px'}},
    'typeahead-popup': {base: {...tray, padding: '3px'}},
    'complex-selector-popup': {base: {boxShadow: moulded(4, FLOATING)}},
    'dropdown-menu-item': {base: row},
    // The chosen row stays down. In a list of many, the ticks say it already.
    'selector-option-row': {
      base: row,
      selected: {backgroundColor: 'var(--skeu-well)', boxShadow: 'inset 0 1px 3px var(--skeu-well-shade), 0 1px 0 var(--skeu-light)', [LIFTED]: raised},
    },
    'multi-selector-option': {base: row, selected: {boxShadow: 'none', [LIFTED]: raised}},
    'selector-check': {base: {color: 'var(--color-icon-accent)'}},
    'typeahead-option': {base: row},
    tooltip: {base: {color: '#f7f3ec', borderRadius: '12px', boxShadow: `${satin}, 0 3px 0 var(--skeu-dark-side), 0 6px 4px var(--skeu-cast), var(--shadow-med)`}},
    toast: {
      base: {boxShadow: `${satin}, inset 0 -4px 6px #0000001f, 0 3px 0 var(--skeu-dark-side), 0 5px 4px var(--skeu-cast), var(--shadow-med)`},
      'type:error': {'--skeu-dark-side': 'color-mix(in oklab, var(--color-error), #2a0f0b 34%)', backgroundColor: 'var(--color-error)'},
    },
    button: {
      base: {...key, [PRESS]: down, [OFF]: {boxShadow: cap(0), transform: 'translateY(3px)'}},
      'variant:ghost': {[PRESS]: {boxShadow: 'none', transform: 'none'}, [OFF]: {boxShadow: 'none', transform: 'none'}},
    },
    'toggle-button': {
      base: {[OWN]: keyFace, [`${OWN}::after`]: CATCH, [OWN + PRESS]: down},
      // Latched: it rests part of the way down, in the lead colour.
      'isPressed:true': {
        [OWN]: {
          backgroundColor: 'var(--color-accent)', color: 'var(--color-on-accent)', fontWeight: 'var(--font-weight-bold)',
          boxShadow: cap(2), transform: 'translateY(3px)',
        },
        [`${OWN}:hover`]: {backgroundColor: 'var(--color-accent)', boxShadow: cap(2), transform: 'translateY(3px)'},
      },
    },
    'switch-thumb': {
      base: {
        transitionDuration: '300ms',
        // The far end of the channel gives a little.
        transitionTimingFunction: 'linear(0, 0.3 16%, 0.78 32%, 1.04 48%, 1.06 58%, 1.01 76%, 1)',
      },
    },
    // The chosen tab is a short grape bar in the scored line.
    tab: {selected: {backgroundColor: 'transparent', backgroundImage: 'none', boxShadow: 'none', fontWeight: 'var(--font-weight-bold)'}},
    'tab-list': {
      base: {
        backgroundImage: 'linear-gradient(var(--skeu-score), var(--skeu-score)), linear-gradient(var(--skeu-light), var(--skeu-light))',
        backgroundPosition: '0 calc(100% - 1px), 0 100%',
      },
    },
    'tab-indicator': {base: {height: '4px', borderRadius: '4px', backgroundColor: 'var(--color-accent)', boxShadow: 'inset 0 1px 1px light-dark(#ffffff66, #ffffff40)'}},

    token: {base: {borderRadius: '999px', boxShadow: `${satin}, 0 1px 2px var(--skeu-cast)`}},
    badge: {base: {borderRadius: '999px', boxShadow: `${satin}, 0 1px 2px var(--skeu-cast)`}},
    avatar: {base: {boxShadow: '0 2px 3px var(--skeu-cast)'}},
    'status-dot': {base: {backgroundImage: 'none', boxShadow: 'inset 0 1px 1px #ffffff66, 0 1px 1px var(--skeu-cast)'}},
    'kbd-key': {base: {borderWidth: '0', paddingInline: '7px'}},

    'chat-message-bubble': {
      'variant:filled': {borderRadius: '20px'},
      // What you say is a paler cast of the lead colour.
      'variant:filled+sender:user': {backgroundColor: 'var(--color-accent-muted)'},
    },
    'chat-composer': {
      base: {
        boxShadow: 'none',
        ':is(*) > [data-astryx-field-frame]': {
          backgroundColor: 'var(--skeu-well)',
          boxShadow: 'inset 0 2px 5px var(--skeu-well-shade), 0 1px 0 var(--skeu-light)',
        },
      },
    },
    'step-bar': {
      base: {
        backgroundColor: 'var(--skeu-well)',
        ':is([data-orientation="horizontal"] *)': {height: '12px', marginBlockEnd: '4px'},
      },
    },
    'calendar-range': {
      base: {
        backgroundColor: 'var(--skeu-well)',
        backgroundImage: 'linear-gradient(var(--skeu-well-shade), transparent 26%)',
        ':not([data-end])': {marginInlineEnd: '-1px'},
      },
    },
    'calendar-day': {selected: {boxShadow: `${satin}, 0 2px 0 ${side}, 0 4px 4px var(--skeu-cast)`}},
    'progress-bar-fill': {base: {borderRadius: '999px', backgroundImage: 'none', boxShadow: satin}},
  },
});

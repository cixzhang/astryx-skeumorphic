import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {cardstockTheme} from 'astryx-skeuomorphic/themes/cardstock';

// `extends` replaces a nested state block whole when the key matches, so these
// spell the same state differently and add to the base's block instead.
const PRESS = ':where(*):active:where(:not(:disabled,[aria-disabled="true"]))';
const HOVER = ':where(*):hover:where(:not(:disabled,[aria-disabled="true"]))';
const OFF = ':where(*):is(:disabled,[aria-disabled="true"])';
const OWN = ':is(.astryx-button):where(:not(:disabled,[aria-disabled="true"]))';

// Lamps. Amber is the console's own light; the rest each mean something.
const AMBER = '#ff8f1f';
const RED = '#ff4a2b';
const GREEN = '#6fe886';
const CYAN = '#58c8e8';
/** Legends engraved in a lit cap, dark because the light is behind them. */
const ENGRAVED = '#1c0b00';

const fade = (color: string, percent: number) =>
  `color-mix(in srgb, ${color} ${percent}%, transparent)`;

/** Which lamp stands behind each tint of card. */
const TINTS = {
  blue: '#0c1a20', cyan: '#0c1a20', teal: '#0c1a18', green: '#0d1a10', gray: '#151413',
  purple: '#17131a', pink: '#1e100e', red: '#1e0f0c', orange: '#1b1208', yellow: '#1a1408',
};

/** Colours that change between the painted housing and a display, as [housing, display]. */
const INKS: Record<string, [string, string]> = {
  '--color-text-primary': ['#1f1a14', '#ffe6cc'],
  '--color-text-secondary': ['#4a4339', '#d0a478'],
  '--color-text-disabled': ['#6f6a60', '#7d6f62'],
  '--color-text-accent': ['#7a3200', '#ffa347'],
  '--color-text-yellow': ['#4a3300', '#ffc861'],
  '--color-text-orange': ['#662500', '#ffa95e'],
  '--color-text-green': ['#0c3d18', '#8ff0a0'],
  '--color-text-teal': ['#083d3c', '#84e3d3'],
  '--color-text-cyan': ['#0a3a52', '#8ad8f2'],
  '--color-text-blue': ['#0a3a52', '#8ad8f2'],
  '--color-text-purple': ['#3b2160', '#cdbcf2'],
  '--color-text-pink': ['#6b1230', '#ffa9a4'],
  '--color-text-red': ['#7a1200', '#ff9d88'],
  '--color-text-gray': ['#3a352d', '#d9cbbb'],
  '--color-text-error': ['#8f1500', '#ff9d88'],
  '--color-icon-primary': ['#1f1a14', '#ffe6cc'],
  '--color-icon-secondary': ['#4a4339', '#d0a478'],
  '--color-icon-disabled': ['#6f6a60', '#7d6f62'],
  '--color-icon-accent': ['#7a3200', '#ffa347'],
  '--color-on-warning-muted': ['#4a2f00', '#ffc24d'],
  '--color-on-error-muted': ['#750200', '#ff9d88'],
  '--color-border': ['#5c574e59', '#ff8f1f38'],
  '--color-border-control': ['#5c574e', '#7a5533'],
  '--color-accent-muted': ['#e9cec0', '#5c2600'],
  '--color-overlay-hover': ['#0000000f', '#ff8f1f1f'],
  '--color-overlay-pressed': ['#0000001f', '#ff8f1f38'],
  '--focus-outline-color': ['#00647d', CYAN],
};
/** The scene's own colours that do the same. */
const FACES: Record<string, [string, string]> = {
  '--skeu-light': ['#ffffff66', '#ffe2be14'],
  '--skeu-key-light': ['#ffffff80', '#ffe2be40'],
  '--skeu-shade': ['#00000026', '#00000080'],
  '--skeu-cast': ['#00000033', '#000000b3'],
  '--skeu-edge': ['#0000004d', '#ff8f1f40'],
  '--skeu-score': ['#5c574e', '#ff8f1f66'],
  '--skeu-key': ['#d8d4c9', '#1c1511'],
  '--skeu-well': ['#0b0908', '#070504'],
};
const asPairs = (colors: Record<string, [string, string]>) =>
  Object.fromEntries(Object.entries(colors).map(([name, [light, dark]]) => [name, `light-dark(${light}, ${dark})`]));

/**
 * Displays stay dark glass when the room lights come on. The tokens are worked
 * out once at the theme's root, so a display states its pairs again and reads
 * them in a dark scheme.
 */
const display = {colorScheme: 'dark', ...asPairs(INKS), ...asPairs(FACES)};

/** Tall, tight lettering for anything stamped, engraved or lit. */
const legend = {
  fontFamily: 'var(--font-family-heading)',
  fontWeight: '500',
  letterSpacing: '0.045em',
  textTransform: 'uppercase',
};

/**
 * A backlit switch cap in CSS, for dialogs and for pages with no WebGL. Five
 * shadows in every state, so the browser can move between them.
 */
const cap = (color: string, level: number) => ({
  backgroundImage: [
    `radial-gradient(70% 90% at 50% 48%, rgb(255 235 200 / ${0.34 * level}), transparent)`,
    `linear-gradient(${fade(color, 100 * Math.min(1, level))}, ${fade(color, 100 * Math.min(1, level))})`,
  ].join(', '),
  backgroundBlendMode: 'normal',
  boxShadow: [
    `inset 0 0 5px rgb(40 8 0 / ${0.35 * level + 0.2})`,
    `inset 0 1px 0 rgb(255 240 220 / ${0.1 + 0.3 * level})`,
    '0 0 0 2px #050403',
    '0 0 0 3px light-dark(#8e8a80, #2c2926)',
    `0 0 ${10 + 12 * level}px 3px ${fade(color, 45 * level)}`,
  ].join(', '),
});
const down = {transform: 'translateY(1px) scale(0.985)'};

/** Black glass in a machined frame, for the sheets the scene does not draw. */
const glass = {
  ...display,
  color: 'var(--color-text-primary)',
  backgroundImage:
    'linear-gradient(rgb(255 226 190 / 0.05), transparent 14px), radial-gradient(120% 120% at 50% 40%, rgb(255 122 20 / 0.055), transparent 75%)',
  backgroundBlendMode: 'normal',
};
const FRAME = [
  'inset 0 0 0 1px #000', 'inset 0 3px 12px #000',
  // From the glass outward: gap, chamfer, flat, and an edge lit from above.
  '0 0 0 1px #000', '0 1px 0 2px #5a5148', '0 0 0 2px #1a1815',
  '0 0 0 6px #302d29', '0 -1px 0 6.5px #6a645b', '0 1px 0 6.5px #0c0b0a',
].join(', ');

/** The same for anything that floats, which has no card colour of its own. */
const floating = {...glass, backgroundColor: '#100d0b'};

const readout = {
  ...display,
  '--color-text-primary': '#ffb673',
  '--color-text-secondary': '#b98a5e',
  // Being written in: the one cold light on the console.
  '--color-accent': CYAN,
};

/** A thin readout let into the housing, for text that the scene does not draw. */
const slot = (line: string) => [
  'inset 0 0 0 1px #000', `inset 0 0 0 2px ${line}`, 'inset 0 4px 8px #000000b3',
  '0 0 0 1px #000', '0 1px 0 1.5px light-dark(#ffffff66, #3a342d)',
].join(', ');

/** The outline every avatar is cut to, and the face inside its lit edge. */
const HEXAGON = 'polygon(25% 3.5%, 75% 3.5%, 100% 50%, 75% 96.5%, 25% 96.5%, 0 50%)';
const HEXAGON_FACE = 'polygon(calc(25% + 1px) calc(3.5% + 1.5px), calc(75% - 1px) calc(3.5% + 1.5px), calc(100% - 1.8px) 50%, calc(75% - 1px) calc(96.5% - 1.5px), calc(25% + 1px) calc(96.5% - 1.5px), 1.8px 50%)';
const initials = {
  fontFamily: 'var(--font-family-heading)',
  borderRadius: '0',
  color: '#ff9c42',
};
const hexagonFace = {
  backgroundColor: '#1a0f07',
  backgroundImage: 'radial-gradient(#3a1c08, #140a05 75%)',
  clipPath: HEXAGON_FACE,
};

/** A dark control room: backlit switches, segmented meters and lamps behind glass. */
export const neonTheme = defineTheme({
  name: 'neon',
  extends: cardstockTheme,

  palette: themePalette({
    accent: '#c45a00',
    neutral: '#7a736b',
    danger: '#c42410',
    recipe: 'astryx-oklch-v2',
  }),

  typography: {
    scale: {base: 15, ratio: 1.26},
    body: {family: 'Barlow Semi Condensed', fallbacks: '"Arial Narrow", system-ui, sans-serif'},
    heading: {
      family: 'Antonio',
      fallbacks: '"Oswald", "Arial Narrow", Impact, sans-serif',
      weight: 'medium',
    },
  },
  // A lamp comes up at once. The scene lets it die away more slowly.
  motion: {fast: 90, medium: 260, slow: 700, ratio: 0.75},

  localTokens: {
    ...FACES,
    '--skeu-side-shade': '40%',
    '--skeu-rim-shade': '60%',
    '--skeu-tint': '12%',


    '--skeu-sheet-sheen': 'none',
    '--skeu-sheet-depth': '0px',
    '--skeu-sheet-side': ['#00000000', '#00000000'],

    '--skeu-key-sheen': 'none',
    '--skeu-key-sheen-down': 'none',
    '--skeu-travel': '1px',
    '--skeu-knob': ['#b9b4aa', '#8f8a82'],
    '--skeu-knob-scale': '0.75 1.2',

    // Slots and readouts are dark glass in both modes.
    '--skeu-well-shade': ['#000000', '#000000'],
    '--skeu-well-rim': ['#00000099', '#ff8f1f26'],
    '--skeu-groove': '12px',
  },

  tokens: {
    ...INKS,
    '--color-background-body': ['#c6c3b9', '#100f0e'],
    '--color-background-surface': ['#c6c3b9', '#0b0908'],
    '--color-background-card': ['#0b0908', '#0b0908'],
    '--color-background-popover': ['#100d0b', '#100d0b'],
    '--color-background-muted': ['#b3b0a6', '#0c0b0a'],
    '--color-accent': [AMBER, AMBER],
    '--color-on-accent': [ENGRAVED, ENGRAVED],
    '--color-error': [RED, RED],
    '--color-on-error': ['#1f0400', '#1f0400'],
    ...Object.fromEntries(Object.entries(TINTS).map(([name, dark]) => [`--color-background-${name}`, [dark, dark]])),
    '--radius-inner': '2px',
    '--radius-element': '3px',
    '--radius-container': '7px',
    '--radius-chat': '5px',
    // Toasts and tooltips are displays, so both modes pick pale lettering.
    '--color-background-inverted': ['#100d0b', '#100d0b'],
    '--shadow-low': FRAME,
    '--shadow-med': `${FRAME}, 0 12px 26px #000000b3`,
    '--shadow-high': `${FRAME}, 0 30px 70px #000000d9, 0 0 90px #ff7a1424`,
  },

  components: {
    // The scene's ground runs to the foot of the window, past short content.
    'layout-content': {base: {':has(> [data-skeu-scene])': {overflowClipMargin: '100vh'}}},

    heading: {
      base: {
        letterSpacing: '0.01em',
        ':is(.astryx-heading)[data-color="primary"]': {color: 'light-dark(#1f1a14, #ff9c42)'},
        // Phosphor spreads a little in the glass: a tight core, a faint tail.
        textShadow: '0 0 1px light-dark(transparent, #ff7a1466), 0 0 12px light-dark(transparent, #ff6a0a40)',
      },
      'level:1': {textTransform: 'uppercase'},
      'level:3': {textTransform: 'uppercase', letterSpacing: '0.04em'},
    },
    // Every card is a display but the muted one, which is a tray in the housing.
    card: {
      'variant:default': glass,
      'variant:muted': {'--skeu-well': 'var(--color-background-muted)', '--skeu-well-shade': '#00000066'},
      ...Object.fromEntries(Object.keys(TINTS).map(name => [`variant:${name}`, glass])),
    },
    'selectable-card': {
      'selected:true': {
        transform: 'none',
        boxShadow: `inset 0 0 40px #ff8f1f26, ${FRAME}`,
      },
    },
    ...Object.fromEntries(
      ['popover', 'hover-card', 'dropdown-menu', 'context-menu', 'selector-popup',
        'multi-selector-popup', 'complex-selector-popup', 'typeahead-popup', 'drawer',
        'bottom-sheet', 'mobile-nav-drawer', 'toast', 'tooltip'].map(name => [name, {base: floating}]),
    ),
    // The same ruled line the drawn displays carry.
    dialog: {base: {...floating, boxShadow: `inset 0 0 0 7px #0d0a08, inset 0 0 0 8px #ff8f1f3d, ${FRAME}, 0 30px 70px #000000d9, 0 0 90px #ff7a1424`}},
    banner: {base: {...display, color: 'var(--color-text-primary)', '--color-text-primary': '#ffc24d'}},

    button: {
      base: {
        ...legend,
        ...cap(AMBER, 0.05),
        color: 'light-dark(#1f1a14, #ffb673)',
        // The legend goes back to amber as the lamp behind it dies, not before.
        transitionProperty: 'transform, color, background-color, box-shadow, opacity',
        transitionDuration: '90ms, 200ms, 90ms, 90ms, 90ms',
        [HOVER]: {...cap(AMBER, 0.14), backgroundColor: 'var(--skeu-face)'},
        [PRESS]: {...cap(AMBER, 0.95), ...down, color: ENGRAVED, transitionDuration: '60ms'},
        [OFF]: {...cap(AMBER, 0), opacity: '1', color: 'light-dark(#6f6a60, #6e6257)'},
      },
      'variant:primary': {
        ...cap(AMBER, 0.92),
        color: ENGRAVED,
        [HOVER]: cap(AMBER, 1),
        [PRESS]: {...cap(AMBER, 1.5), ...down},
      },
      'variant:destructive': {
        ...cap(RED, 0.92),
        color: 'var(--color-on-error)',
        [HOVER]: cap(RED, 1),
        [PRESS]: {...cap(RED, 1.5), ...down},
      },
      'variant:ghost': {
        ...legend,
        backgroundImage: 'none',
        boxShadow: 'none',
        color: 'light-dark(#1f1a14, #ffb673)',
        [HOVER]: {backgroundImage: 'none', backgroundColor: fade(AMBER, 12), boxShadow: 'none'},
        [PRESS]: {backgroundImage: 'none', backgroundColor: fade(AMBER, 30), boxShadow: 'none', transform: 'none', color: 'light-dark(#1f1a14, #ffd9b0)'},
      },
    },
    'toggle-button': {
      base: {
        [OWN]: {...cap(GREEN, 0.04), color: 'light-dark(#1f1a14, #ffb673)', transitionDuration: '60ms'},
        [OWN + ':hover']: cap(GREEN, 0.12),
        [OWN + PRESS]: {...cap(GREEN, 0.7), ...down, color: '#021a08'},
      },
      // Latched, and live: the lamp behind it is green.
      'isPressed:true': {
        [OWN]: {...cap(GREEN, 0.9), ...down, color: '#021a08'},
        [`${OWN}:hover`]: {...cap(GREEN, 1), ...down},
      },
    },
    'segmented-control-item': {
      base: {...legend, color: '#d0a478'},
      selected: {...cap(AMBER, 0.85), color: ENGRAVED},
    },
    tab: {
      base: {...legend, letterSpacing: '0.03em'},
      selected: {
        backgroundColor: 'transparent',
        backgroundImage: 'none',
        boxShadow: 'none',
        color: 'light-dark(#1f1a14, #ff9c42)',
      },
    },
    'tab-indicator': {
      base: {
        height: '3px',
        borderRadius: '1px',
        backgroundColor: AMBER,
        boxShadow: `0 0 2px ${fade(AMBER, 80)}, 0 0 10px ${fade(AMBER, 40)}`,
      },
    },

    ...Object.fromEntries(
      ['text-input', 'text-area', 'number-input', 'date-input', 'date-range-input', 'time-input',
        'typeahead', 'tokenizer'].map(name => [name, {base: readout}]),
    ),
    // The dashes stand inside the glass, clear of its ruled edge.
    'file-input': {
      base: readout,
      'mode:dropzone': {':is(.astryx-file-input)': {'--color-text-secondary': '#c99a6b'}, borderColor: 'transparent', outline: `1px dashed ${fade(AMBER, 45)}`, outlineOffset: '-8px'},
    },
    selector: {'variant:input': readout},
    'multi-selector': {'variant:input': readout},

    'slider-thumb': {
      base: {borderRadius: '2px', ':focus-visible': {outline: '2px solid var(--focus-outline-color)', outlineOffset: '3px'}},
    },
    switch: {
      base: {borderRadius: '4px', colorScheme: 'dark'},
      checked: {
        backgroundColor: GREEN,
        backgroundImage: 'linear-gradient(#0005, transparent 40% 60%, #0005)',
      },
    },
    'switch-thumb': {base: {borderRadius: '3px'}},
    'checkbox-indicator': {
      base: {borderRadius: '3px', colorScheme: 'dark'},
      checked: cap(AMBER, 0.9),
    },
    'radio-indicator': {base: {colorScheme: 'dark'}, checked: cap(AMBER, 0.9)},
    'radio-indicator-dot': {base: {borderRadius: '1px', backgroundColor: ENGRAVED, boxShadow: 'none', scale: '0.7'}},
    'progress-bar-track': {base: {borderRadius: '2px'}},
    'progress-bar-fill': {
      base: {
        borderRadius: '1px',
        backgroundImage: 'repeating-linear-gradient(90deg, transparent 0 5px, #070504 5px 7px)',
        boxShadow: 'none',
      },
      // How far something has got is a live reading.
      'variant:accent': {backgroundColor: GREEN},
    },

    avatar: {
      base: {
        clipPath: HEXAGON,
        borderRadius: '0',
        backgroundColor: '#ff8f1f',
      },
    },
    'avatar-fallback': {base: {...initials, ...hexagonFace}},
    'avatar-group-overflow': {
      base: {
        ...initials,
        clipPath: HEXAGON,
        borderWidth: '0',
        backgroundColor: AMBER,
        backgroundImage: 'none',
        '::before': {content: '""', position: 'absolute', inset: '0', zIndex: '-1', ...hexagonFace},
      },
    },
    ...Object.fromEntries(
      ['badge', 'token'].map(name => [name, {
        base: {
          ...display,
          borderRadius: '2px',
          backgroundImage: 'linear-gradient(rgb(255 255 255 / 0.05), transparent 45%)',
          boxShadow: 'inset 0 0 0 1px color-mix(in srgb, currentColor 45%, transparent), inset 0 0 8px color-mix(in srgb, currentColor 16%, transparent), 0 0 0 1px #000',
        },
        ...(name === 'token' && {'color:default': {backgroundColor: '#17130f', color: '#e8cfb4'}}),
      }]),
    ),
    'status-dot': {
      base: {
        backgroundImage: 'radial-gradient(circle at 50% 45%, rgb(255 236 214 / 0.75), transparent 55%)',
        boxShadow: '0 0 0 1.5px #0a0807, 0 0 5px 1px color-mix(in srgb, currentColor 30%, transparent)',
      },
      'variant:error': {backgroundColor: RED, color: RED, boxShadow: `0 0 0 1.5px #0a0807, 0 0 7px 2px ${fade(RED, 70)}, 0 0 20px 4px ${fade(RED, 28)}`},
      'variant:success': {backgroundColor: GREEN, color: GREEN},
      'variant:neutral': {backgroundColor: '#3a322b', backgroundImage: 'none', boxShadow: '0 0 0 1.5px #0a0807'},
    },
    // ---- Larger parts ---------------------------------------------------------
    'pagination-item': {
      selected: {...cap(AMBER, 0.85), '--skeu-face': 'var(--color-accent)', ':is(.astryx-button)': {color: ENGRAVED}},
    },
    // Days are square keys on the glass. The canvas is under the strip, so all
    // of this is CSS.
    'calendar-day': {
      base: {borderRadius: '3px'},
      selected: {
        ...cap(AMBER, 0.9),
        boxShadow: `inset 0 0 5px rgb(40 8 0 / 0.5), inset 0 1px 0 rgb(255 240 220 / 0.4), 0 0 14px 1px ${fade(AMBER, 40)}`,
      },
    },
    'calendar-range': {
      base: {
        borderRadius: '0',
        backgroundImage: 'linear-gradient(#ff8f1f1f, transparent 30% 70%, #ff8f1f14)',
        boxShadow: `inset 0 1px 0 ${fade(AMBER, 55)}, inset 0 -1px 0 ${fade(AMBER, 55)}`,
      },
      start: {borderStartStartRadius: '3px', borderEndStartRadius: '3px'},
      end: {borderStartEndRadius: '3px', borderEndEndRadius: '3px'},
    },
    // The same segmented meter the sliders have.
    'step-bar': {
      base: {
        height: '9px',
        marginBlockEnd: '6px',
        borderRadius: '2px',
        backgroundColor: '#1d1009',
        boxShadow: '0 0 0 1.5px #050403, 0 0 0 2.5px light-dark(#8e8a80, #2c2926)',
        '::before': {backgroundImage: 'linear-gradient(#0005, transparent 40% 65%, #0004)'},
        '::after': {
          content: '""',
          position: 'absolute',
          inset: '0',
          borderRadius: 'inherit',
          backgroundImage: 'repeating-linear-gradient(90deg, transparent 0 5px, #070504 5px 7px)',
          boxShadow: 'inset 0 0 0 1px #070504',
        },
      },
    },
    'step-indicator': {
      base: {
        // The tick is cut out of the lamp in this colour.
        '--color-background-surface': ENGRAVED,
        '--color-background-muted': '#1c1511',
        borderRadius: '50%',
        backgroundColor: '#1c1511',
        boxShadow: '0 0 0 1.5px #050403, 0 0 0 2.5px light-dark(#8e8a80, #2c2926)',
      },
      'progress:not-started': {color: '#ffc48a', fontSize: '10px'},
    },
    'table-header-cell': {base: legend},
    'collapsible-trigger': {base: legend},
    'chat-message-bubble': {
      'variant:filled': {
        ...display,
        color: 'var(--color-text-primary)',
        backgroundColor: '#0d0a08',
        backgroundImage: 'none',
        boxShadow: slot('#ff8f1f38'),
      },
      // One's own words are lit; what comes back is only shown.
      'sender:user': {'--color-text-primary': '#ffb673', backgroundImage: 'radial-gradient(120% 160% at 50% 50%, #ff7a141f, transparent)'},
    },
    'chat-send-button': {base: {':is(.astryx-button)': {borderRadius: '3px'}}},
    'chat-composer': {
      base: {
        ...readout,
        boxShadow: 'none',
        '--shadow-low': slot('#ff8f1f38'),
        '--shadow-med': slot('#ff8f1f66'),
        ':focus-within': {'--shadow-med': slot(CYAN)},
      },
    },

    // A ruled line, lit on a display and scored on the housing.
    divider: {
      'orientation:horizontal': {
        overflow: 'visible',
        backgroundImage: 'none',
        backgroundColor: 'var(--skeu-score)',
        boxShadow: 'none',
      },
    },
  },
});

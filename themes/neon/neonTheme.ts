import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {defineSyntaxTheme} from '@astryxdesign/core/theme/syntax';
import {cardstockTheme} from 'astryx-skeuomorphic/themes/cardstock/base';
import {darkOnly} from './darkOnly';
import {dataColors} from 'astryx-skeuomorphic/themes/cardstock/dataColors';
import {neonIndicators} from './indicators.js';
import {marks, steps} from './marks.js';

// `extends` replaces a nested state block whole when the key matches, so these
// spell the same state differently and add to the base's block instead.
const PRESS = ':where(*):active:where(:not(:disabled,[aria-disabled="true"]))';
const HOVER = ':where(*):hover:where(:not(:disabled,[aria-disabled="true"]))';
/** One that is loading cannot be used either, but its lamps are on. */
const OFF = ':where(*):is(:disabled,[aria-disabled="true"]):where(:not([aria-busy="true"]))';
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

/** Lettering, icons and lines. */
const INKS = {
  '--color-text-primary': '#ffe6cc',
  '--color-text-secondary': '#d0a478',
  '--color-text-disabled': '#7d6f62',
  '--color-text-accent': '#ffa347',
  '--color-text-yellow': '#ffc861',
  '--color-text-orange': '#ffa95e',
  '--color-text-green': '#8ff0a0',
  '--color-text-teal': '#84e3d3',
  '--color-text-cyan': '#8ad8f2',
  '--color-text-blue': '#8ad8f2',
  '--color-text-purple': '#cdbcf2',
  '--color-text-pink': '#ffa9a4',
  '--color-text-red': '#ff9d88',
  '--color-text-gray': '#d9cbbb',
  '--color-text-error': '#ff9d88',
  '--color-text-info': 'var(--color-text-blue)',
  '--color-text-success': 'var(--color-text-green)',
  '--color-text-warning': 'var(--color-text-yellow)',
  '--color-icon-primary': '#ffe6cc',
  '--color-icon-secondary': '#d0a478',
  '--color-icon-disabled': '#7d6f62',
  '--color-icon-accent': '#ffa347',
  '--color-on-info': '#ffffff',
  '--color-on-success': '#ffffff',
  '--color-on-warning': '#13100e',
  '--color-on-info-muted': '#418bfc',
  '--color-on-success-muted': '#37a142',
  '--color-on-warning-muted': '#ffc24d',
  '--color-on-error-muted': '#ff9d88',
  '--color-border': '#ff8f1f38',
  '--color-border-control': '#7a5533',
  '--color-accent-muted': '#5c2600',
  '--color-overlay-hover': '#ff8f1f1f',
  '--color-overlay-pressed': '#ff8f1f38',
  '--focus-outline-color': CYAN,
};

/**
 * A field makes its own lettering amber. What stands in one or opens from it,
 * a token or a menu, goes back to the console's.
 */
const display = {
  '--color-text-primary': INKS['--color-text-primary'],
  '--color-text-secondary': INKS['--color-text-secondary'],
};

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
    '0 0 0 3px #2c2926',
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
  '0 0 0 1px #000', '0 1px 0 1.5px #3a342d',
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

/**
 * A dark control room: backlit switches, segmented meters and lamps behind
 * glass. It is dark only, because a lit room has no use for lamps: it looks
 * the same in `mode="light"` as in `mode="dark"`.
 */
/**
 * Code is on a terminal: a tube behind bowed glass, with its lines swept across
 * it. The words glow, and light the edge of the glass.
 */
const terminal = {
  base: {
    backgroundColor: '#0a0503',
    backgroundImage: 'radial-gradient(120% 130% at 50% 45%, #ff8f1f1f, #ff8f1f0a 55%, transparent 82%)',
    borderColor: 'transparent',
    borderRadius: '14px',
    boxShadow: [
      'inset 0 0 0 1px #000', 'inset 0 0 14px #ff8f1f26', 'inset 0 6px 16px #000000b3',
      '0 0 0 1px #ff8f1f33', '0 0 0 4px #24201d', '0 -1px 0 4px #5a524a', '0 2px 0 4px #0c0a09', '0 0 22px 2px #ff7a141f',
    ].join(', '),
    // On the glass, over the words: faint enough to read through.
    '::after': {
      content: '""', position: 'absolute', inset: '0', borderRadius: 'inherit', pointerEvents: 'none',
      backgroundImage: [
        'radial-gradient(90% 55% at 28% -12%, #ffe9d017, transparent 70%)',
        'radial-gradient(110% 120% at 50% 50%, transparent 62%, #00000059)',
        'repeating-linear-gradient(#0000 0 2px, #00000038 2px 3px)',
      ].join(', '),
    },
    ':is(*) code': {textShadow: '0 0 7px #ff8f1f73'},
    ':is(*) .astryx-code-block-copy-button': {...cap(AMBER, 0.14), color: '#ffb673'},
    ':is(*) .astryx-code-block-copy-button:hover': cap(AMBER, 0.4),
  },
};

export const neonTheme = darkOnly(defineTheme({
  name: 'neon',
  extends: cardstockTheme,
  indicators: neonIndicators,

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

  // Four inks for code, on a well. The rest is in the theme's text colours.
  syntax: defineSyntaxTheme({
    name: 'neon',
    tokens: {
      keyword: '#ff9a3c',
      tag: '#ff9a3c',
      string: '#5fe08a',
      number: '#ff8a73',
      constant: '#ff8a73',
      function: '#5fd3e6',
      type: '#5fd3e6',
      attribute: '#5fd3e6',
      variable: 'var(--color-text-primary)',
      property: 'var(--color-text-primary)',
      operator: 'var(--color-text-secondary)',
      punctuation: 'var(--color-text-secondary)',
      comment: 'var(--color-text-secondary)',
      background: 'var(--skeu-well)',
    },
  }),

  localTokens: {
    '--skeu-glint': '#ffe2be14',
    '--skeu-key-light': '#ffe2be40',
    '--skeu-shade': '#00000080',
    '--skeu-cast': '#000000b3',
    '--skeu-edge': '#ff8f1f40',
    '--skeu-score': '#ff8f1f66',
    '--skeu-key': '#1c1511',
    '--skeu-accent-face': '#1c1511',
    '--skeu-well': '#070504',
    '--skeu-side-shade': '40%',
    '--skeu-rim-shade': '60%',
    '--skeu-tint': '12%',

    '--skeu-sheet-sheen': 'none',
    '--skeu-sheet-depth': '0px',
    '--skeu-sheet-side': '#00000000',

    '--skeu-key-sheen': 'none',
    '--skeu-key-sheen-down': 'none',
    '--skeu-travel': '1px',
    '--skeu-knob': '#8f8a82',
    '--skeu-knob-scale': '0.75 1.2',

    '--skeu-well-shade': '#000000',
    '--skeu-well-rim': '#ff8f1f26',
    '--skeu-groove': '12px',
  },

  tokens: {
    ...Object.fromEntries(Object.entries(dataColors(0.17, 0.08, {blue: [222, 0.13, 0.5, 0.76], orange: [54, 0.17, 0.6, 0.74]})).map(([name, [, dark]]) => [name, dark])),
    ...INKS,
    '--color-background-body': '#100f0e',
    '--color-background-surface': '#0b0908',
    '--color-background-card': '#0b0908',
    '--color-background-popover': '#100d0b',
    '--color-background-muted': '#0c0b0a',
    '--color-accent': AMBER,
    '--color-on-accent': ENGRAVED,
    '--color-error': RED,
    '--color-on-error': '#1f0400',
    ...Object.fromEntries(Object.entries(TINTS).map(([name, dark]) => [`--color-background-${name}`, dark])),
    '--radius-inner': '2px',
    '--radius-element': '3px',
    '--radius-container': '7px',
    '--radius-chat': '5px',
    // Toasts and tooltips are displays, not the page's opposite.
    '--color-background-inverted': '#100d0b',
    '--shadow-low': FRAME,
    '--shadow-med': `${FRAME}, 0 12px 26px #000000b3`,
    '--shadow-high': `${FRAME}, 0 30px 70px #000000d9, 0 0 90px #ff7a1424`,
  },

  // For words an app sets on something pale, such as a photograph.
  onLight: {
    tokens: {
      '--color-text-secondary': '#4a4339',
      '--color-text-disabled': '#6f6a60',
      '--color-text-accent': '#7a3200',
      '--color-icon-secondary': '#4a4339',
      '--color-icon-disabled': '#6f6a60',
      '--color-icon-accent': '#7a3200',
      '--color-border': '#5c574e59',
      '--color-border-control': '#5c574e',
      '--color-overlay-hover': '#0000000f',
      '--color-overlay-pressed': '#0000001f',
      '--focus-outline-color': '#00647d',
    },
    components: {
      heading: {base: {textShadow: 'none', ':is(.astryx-heading)[data-color="primary"]': {color: 'var(--color-on-light)'}}},
      button: {'variant:ghost': {color: 'var(--color-on-light)', [PRESS]: {color: 'var(--color-on-light)'}}},
    },
  },

  components: {
    ...marks,
    heading: {
      base: {
        letterSpacing: '0.01em',
        ':is(.astryx-heading)[data-color="primary"]': {color: '#ff9c42'},
        // Phosphor spreads a little in the glass: a tight core, a faint tail.
        textShadow: '0 0 1px #ff7a1466, 0 0 12px #ff6a0a40',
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
    'code-block': terminal,
    'code-block-header': {base: {backgroundImage: 'linear-gradient(90deg, #ff8f1f66, #ff8f1f1f)', backgroundSize: 'calc(100% - 32px) 1px', backgroundPosition: '50% 100%', backgroundRepeat: 'no-repeat'}},
    'code-block-title': {base: {...legend, color: '#ffb673'}},
    banner: {base: {...display, color: 'var(--color-text-primary)', '--color-text-primary': '#ffc24d'}},

    button: {
      base: {
        ...legend,
        ...cap(AMBER, 0.05),
        color: '#ffb673',
        // The legend goes back to amber as the lamp behind it dies, not before.
        transitionProperty: 'transform, color, background-color, box-shadow, opacity',
        transitionDuration: '90ms, 200ms, 90ms, 90ms, 90ms',
        [HOVER]: {...cap(AMBER, 0.14), backgroundColor: 'var(--skeu-face)'},
        [PRESS]: {...cap(AMBER, 0.95), ...down, color: ENGRAVED, transitionDuration: '60ms'},
        [OFF]: {...cap(AMBER, 0), opacity: '1', color: '#6e6257'},
      },
      'variant:primary': {
        ...cap(AMBER, 0.92),
        // The plastic is as smoky as any other key's. Cardstock's is the accent.
        '--skeu-face': 'var(--skeu-key)',
        color: ENGRAVED,
        [HOVER]: cap(AMBER, 1),
        [PRESS]: {...cap(AMBER, 1.5), ...down},
        [OFF]: {...cap(AMBER, 0), color: '#6e6257', opacity: '1'},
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
        color: '#ffb673',
        [HOVER]: {backgroundImage: 'none', backgroundColor: fade(AMBER, 12), boxShadow: 'none'},
        [PRESS]: {backgroundImage: 'none', backgroundColor: fade(AMBER, 30), boxShadow: 'none', transform: 'none', color: '#ffd9b0'},
      },
    },
    'toggle-button': {
      base: {
        [OWN]: {...cap(GREEN, 0.04), color: '#ffb673', transitionDuration: '60ms'},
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
        color: '#ff9c42',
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
        'typeahead', 'tokenizer', 'date-time-input-date-segment', 'date-time-input-time-segment'].map(name => [name, {base: readout}]),
    ),
    // The dashes stand inside the glass, clear of its ruled edge.
    'file-input': {
      base: readout,
      'mode:dropzone': {':is(.astryx-file-input)': {'--color-text-secondary': '#c99a6b'}, borderColor: 'transparent', outline: `1px dashed ${fade(AMBER, 45)}`, outlineOffset: '-8px'},
    },
    // A lit plate with black words on it, as long as they are.
    'field-status': {
      base: {
        ...legend, fontWeight: '600', letterSpacing: '0.06em', color: '#0c0504',
        width: 'fit-content', maxWidth: '100%', boxSizing: 'border-box', marginBlockStart: '6px',
        paddingBlock: '4px', paddingInline: '11px 20px', borderRadius: '2px',
      },
      ...Object.fromEntries(Object.entries({error: '#f4513a', warning: '#eda12c', success: '#3fd07c'}).flatMap(([type, face]) =>
        ['attached', 'detached'].map(variant => [`variant:${variant}+type:${type}`, {backgroundColor: face, color: '#0c0504', '--color-icon-error': '#0c0504', '--color-icon-warning': '#0c0504', '--color-icon-success': '#0c0504'}]))),
    },
    selector: {'variant:input': readout},
    'multi-selector': {'variant:input': readout},
    'complex-selector': {'variant:input': readout},

    'slider-thumb': {
      base: {borderRadius: '2px', ':focus-visible': {outline: '2px solid var(--focus-outline-color)', outlineOffset: '3px'}},
    },
    switch: {
      base: {borderRadius: '4px'},
      checked: {
        backgroundColor: GREEN,
        backgroundImage: 'linear-gradient(#0005, transparent 40% 60%, #0005)',
      },
    },
    'switch-thumb': {base: {borderRadius: '3px'}},
    'checkbox-indicator': {
      base: {borderRadius: '3px'},
      checked: cap(AMBER, 0.9),
    },
    'radio-indicator': {checked: cap(AMBER, 0.9)},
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
        boxShadow: '0 0 0 1.5px #050403, 0 0 0 2.5px #2c2926',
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
        boxShadow: '0 0 0 1.5px #050403, 0 0 0 2.5px #2c2926',
        ...steps,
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
}));

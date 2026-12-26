import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {cardstockTheme} from 'astryx-skeumorphic/themes/cardstock';
import {bristle, knife, otherRidges, stroke, topRidge, wash} from './materials';

// `extends` replaces a nested state block whole when the key matches, so these
// spell the same state differently and add to the base's block instead.
// Core marks a finger's press itself, as `:active` can come late or not at all.
const PRESS = ':is(:active,[data-astryx-press="on"]):where(:not(:disabled,[aria-disabled="true"]))';
const OWN = ':is(.astryx-button):where(:not(:disabled,[aria-disabled="true"]))';

/**
 * A stroke with body, for where the scene does not paint: a lit upper left
 * edge, a lip of its own colour squeezed out below, and a shadow no longer
 * than the paint is thick.
 */
const body = (isDown = false) =>
  [
    `inset 1px ${isDown ? '1px 1px' : '1.5px 1.5px'} light-dark(rgb(255 255 255 / ${isDown ? 0.25 : 0.5}), rgb(255 255 255 / ${isDown ? 0.08 : 0.2}))`,
    `inset -1.5px ${isDown ? '-1px 2px' : '-2px 3px'} color-mix(in oklab, var(--skeu-face), transparent 45%)`,
    `inset -1px ${isDown ? '-1px 1px' : '-1.5px 2px'} light-dark(#2f28471f, #f08a4a2e)`,
    `1px ${isDown ? '1px 1px' : '1.5px 1.5px'} var(--skeu-cast)`,
    `1.5px ${isDown ? '1px 2px' : '3px 4px'} var(--skeu-cast)`,
  ].join(', ');

/** Paint gives at once under a finger, and is slow to gather itself again. */
const SETTLE = 'cubic-bezier(0.2, 0.7, 0.2, 1)';
const up = {
  // The bristles are drawn for one height of button, and grow with it.
  backgroundSize: 'auto, auto 100%',
  boxShadow: body(),
  transitionProperty: 'transform, box-shadow, background-color, color, opacity',
  // Only the shape is slow. Words that lag behind a change of mode vanish.
  transitionDuration: 'var(--skeu-settle), var(--skeu-settle), 0ms, 0ms, 160ms',
  transitionTimingFunction: SETTLE,
  fontWeight: 'var(--font-weight-semibold)',
};
const down = {
  boxShadow: body(true),
  backgroundImage: 'var(--skeu-key-texture)',
  backgroundBlendMode: 'hard-light',
  backgroundSize: 'auto 100%',
  transform: 'translateY(var(--skeu-give))',
  transitionDuration: '60ms, 60ms, 0ms, 0ms, 160ms',
};

/** Thin paint, for labels: no more than the edge of it shows. */
const thin = {
  backgroundImage: 'none',
  borderColor: 'transparent',
  boxShadow: 'inset 0.5px 1px 1px var(--skeu-light), 0.5px 1px 1px var(--skeu-cast)',
};
/** Scraped into the paint, and lit along its far rim. */
const groove = 'inset 1px 1.5px 2.5px var(--skeu-well-shade), 0.5px 1px 0 var(--skeu-light)';
/** The edge of a card or a menu, where the knife left a ridge. */
const RIDGE = 'inset 1.5px 1.5px 1px var(--skeu-light), inset -1.5px -1.5px 1.5px light-dark(#3a30501a, #f08a4a1f)';

/**
 * What opens above the page is a painted board: a knifed face, a ridge pushed
 * up along each side, a little thickness, and a shadow of its own. CSS draws it
 * all, so it is there in the first frame.
 */
const board = (level: 'med' | 'high') => ({
  backgroundImage: 'var(--skeu-ridge-top), var(--skeu-ridges), var(--skeu-sheet-texture)',
  backgroundBlendMode: 'hard-light',
  backgroundRepeat: 'repeat-x, repeat-y, repeat-x, repeat-y, repeat',
  backgroundPosition: '0 0, 0 0, 0 100%, 100% 0, 0 0',
  borderColor: 'transparent',
  '--skeu-side': 'color-mix(in oklab, var(--color-background-popover), light-dark(#3a3050, #04090c) var(--skeu-side-shade))',
  boxShadow: `0.5px 1px 0 var(--skeu-side), 1px 2px 0 var(--skeu-side), var(--shadow-${level})`,
});
/** The row in hand: one thin stroke laid over the board. */
const laid = {
  backgroundColor: 'light-dark(#e9d0c4, #48666a)',
  backgroundImage: 'var(--skeu-key-texture)',
  backgroundSize: 'auto 100%',
  backgroundBlendMode: 'hard-light',
  boxShadow: 'inset 0.5px 1px 1px var(--skeu-light), 0.5px 1px 1.5px var(--skeu-cast)',
};
/** The row that was chosen: the same stroke, pressed out flat. */
const chosen = {
  backgroundColor: 'light-dark(#d3dbe2, #54493f)',
  boxShadow: 'inset 0.5px 1px 1.5px var(--skeu-shade), 0 0.5px 0 var(--skeu-light)',
};
const row = {highlighted: laid, selected: chosen, 'selected+highlighted': {...laid, backgroundColor: 'light-dark(#c5d0da, #64564a)'}};
/** The scroller inside is opaque, and would hide the paint. */
const bare = {':is(*) > :not(.astryx-bottom-sheet-handle)': {backgroundColor: 'transparent'}};

/** Pigments thinned with white, or with umber by night. */
const TINTS: Record<string, [light: string, dark: string]> = {
  yellow: ['#eeddb0', '#574a2f'],
  orange: ['#efd2b5', '#5b412f'],
  red: ['#eac5b9', '#5b3733'],
  pink: ['#ecd0cb', '#583f44'],
  purple: ['#d9cfdd', '#463f55'],
  blue: ['#cbd8e2', '#34495a'],
  cyan: ['#c8dbdd', '#2f4d55'],
  teal: ['#c6dad0', '#2d4f49'],
  green: ['#d3dcbd', '#434f35'],
  gray: ['#dfd9cd', '#414a4b'],
};
const INKS: Record<string, [light: string, dark: string]> = {
  yellow: ['#53400f', '#f3dfa6'],
  orange: ['#65360f', '#f7d0a8'],
  red: ['#6d2a20', '#f6c3b6'],
  pink: ['#6b3038', '#f4c8c8'],
  purple: ['#463659', '#ddd0ec'],
  blue: ['#24435e', '#c3dcef'],
  cyan: ['#1d4a53', '#b9e0e4'],
  teal: ['#1d4b3f', '#b9e0d1'],
  green: ['#3a4a1b', '#d8e4b4'],
};
const named = (group: Record<string, [string, string]>, kind: string) =>
  Object.fromEntries(Object.entries(group).map(([hue, pair]) => [`--color-${kind}-${hue}`, pair]));

/** Oil on canvas after Degas: powder blue, dusty rose and ochre, lit from one side. */
export const impastoTheme = defineTheme({
  name: 'impasto',
  extends: cardstockTheme,

  palette: themePalette({
    accent: '#3a5a8a',
    neutral: '#7b756c',
    danger: '#a63d2c',
    recipe: 'astryx-oklch-v2',
  }),

  typography: {
    scale: {base: 15, ratio: 1.25},
    body: {family: 'Mulish', fallbacks: 'system-ui, sans-serif'},
    heading: {family: 'EB Garamond', fallbacks: 'Garamond, Georgia, serif', weight: 'semibold'},
  },
  motion: {fast: 170, medium: 340, slow: 850, ratio: 0.75},

  localTokens: {
    // How far a pressed stroke gives, and how long it takes to come back.
    '--skeu-give': '1.5px',
    '--skeu-settle': '700ms',
    // The two thin washes that the canvas is scumbled with.
    '--skeu-wash-a': ['#c3cbd0', '#264149'],
    '--skeu-wash-b': ['#dacfc9', '#2c3a42'],

    '--skeu-side-shade': '18%',
    '--skeu-rim-shade': '8%',
    '--skeu-light': ['#ffffffa6', '#ffffff1c'],
    '--skeu-key-light': ['#ffffff80', '#ffffff33'],
    '--skeu-shade': ['#3a305026', '#00000059'],
    '--skeu-cast': ['#3a305033', '#04090c66'],
    '--skeu-ground-texture': wash,
    '--skeu-sheet-texture': knife,
    '--skeu-sheet-depth': '0px',
    '--skeu-sheet-side': ['#ffffff00', '#ffffff00'],
    '--skeu-edge': ['#3a305014', '#00000040'],
    '--skeu-score': ['#3a305038', '#00000080'],

    '--skeu-key': ['#e6c3b6', '#45686b'],
    '--skeu-key-texture': stroke,
    // One picture for each side of a board, in the order `board` lays them.
    '--skeu-ridge-top': topRidge,
    '--skeu-ridges': otherRidges,
    '--skeu-key-sheen': 'none',
    '--skeu-key-sheen-down': 'none',
    '--skeu-travel': '2px',
    '--skeu-knob': ['#dc9160', '#ecbf86'],
    '--skeu-knob-scale': '1.25',

    '--skeu-well': ['#dcd3c3', '#1f2f33'],
    '--skeu-well-shade': ['#3a305038', '#04090c99'],
    '--skeu-well-rim': ['#3a305014', '#00000040'],
    '--skeu-groove': '13px',
  },

  tokens: {
    '--color-background-body': ['#d1cfca', '#22343a'],
    '--color-background-surface': ['#eee7da', '#304549'],
    '--color-background-card': ['#eee7da', '#304549'],
    '--color-background-popover': ['#f1ebdf', '#364d51'],
    '--color-background-muted': ['#dcd3c3', '#1f2f33'],
    // A toast is paint like the rest, not its opposite.
    '--color-background-inverted': ['#f1ebdf', '#364d51'],
    '--color-text-primary': ['#26252e', '#f8f0e2'],
    '--color-text-secondary': ['#4b4952', '#d3d8cf'],
    '--color-text-disabled': ['#8a8580', '#7f8f8f'],
    '--color-icon-secondary': ['#605c62', '#b3bfba'],
    '--color-accent': ['#3f5f8c', '#dc9a6e'],
    '--color-on-accent': ['#ffffff', '#2b1409'],
    '--color-text-accent': ['#2d4b78', '#ffd3b4'],
    '--color-icon-accent': ['#2d4b78', '#ffd3b4'],
    '--color-accent-muted': ['#c7d1dc', '#5b4a3c'],
    '--focus-outline-color': ['#3a5a8a', '#ffd3b4'],
    '--color-error': ['#a23b2c', '#c46a55'],
    '--color-background-error-inverted': ['#a23b2c', '#9c4434'],
    '--color-on-error': ['#ffffff', '#1f0803'],
    '--color-warning-muted': ['#e8cd8c', '#5e4a28'],
    '--color-on-warning-muted': ['#4a3608', '#f8e2a8'],
    ...named(TINTS, 'background'),
    ...named(INKS, 'text'),
    '--color-border': ['#3a305024', '#ffffff1f'],
    '--color-border-emphasized': ['#b9b0a2', '#5b6d6d'],
    '--color-border-control': ['#b5aa9a', '#4b6163'],
    '--radius-inner': '6px',
    '--radius-element': '10px',
    '--radius-container': '16px',
    '--shadow-low': `${RIDGE}, 1px 1.5px 1.5px var(--skeu-cast), 1.5px 2.5px 4px var(--skeu-cast)`,
    '--shadow-med': `${RIDGE}, 1px 2px 2px var(--skeu-cast), 3px 6px 12px var(--skeu-cast)`,
    '--shadow-high': `${RIDGE}, 2px 3px 4px var(--skeu-cast), 6px 14px 32px var(--skeu-cast)`,
  },

  components: {
    button: {base: {...up, [PRESS]: down}},
    'toggle-button': {
      base: {[OWN]: up, [OWN + PRESS]: down},
      // Latched: pressed out flat, in the accent, until it is pressed again.
      'isPressed:true': {
        [OWN]: {...down, backgroundColor: 'var(--skeu-face)', '--skeu-face': 'var(--color-accent)', color: 'var(--color-on-accent)'},
        [`${OWN}:hover`]: {...down, backgroundColor: 'var(--skeu-face)', color: 'var(--color-on-accent)'},
      },
    },
    'kbd-key': {base: {borderWidth: '0', backgroundImage: 'none', boxShadow: body(true)}},
    'segmented-control-item': {selected: {boxShadow: body(true), fontWeight: 'var(--font-weight-semibold)'}},
    'pagination-item': {base: {minWidth: 'var(--size-element-md)'}, selected: {boxShadow: body(true)}},
    'slider-thumb': {base: {boxShadow: body()}},
    'switch-thumb': {base: {boxShadow: body()}},
    'progress-bar-fill': {
      base: {backgroundImage: bristle, backgroundBlendMode: 'hard-light', boxShadow: 'none'},
    },
    badge: {base: thin},
    token: {base: thin, 'color:default': {backgroundColor: 'var(--color-background-gray)'}},
    'status-dot': {base: {backgroundImage: 'none', boxShadow: 'none'}},
    // The dab is the avatar, so nothing else is painted round it.
    avatar: {base: {backgroundColor: 'transparent', borderColor: 'transparent'}},
    'avatar-fallback': {base: {backgroundColor: 'light-dark(#ccd5da, #4d6a70)', color: 'var(--color-text-primary)', borderRadius: 'inherit'}},
    'avatar-group-overflow': {base: {backgroundColor: 'light-dark(#dfd3bf, #5d5546)', borderColor: 'transparent'}},

    'chat-message-bubble': {
      'variant:filled': {boxShadow: 'var(--shadow-low)'},
      'variant:filled+sender:user': {backgroundColor: 'light-dark(#cdd9e1, #41606a)'},
    },
    'chat-composer': {
      base: {
        boxShadow: 'none',
        ':is(*) > [data-astryx-field-frame]': {backgroundColor: 'var(--skeu-well)', boxShadow: groove},
      },
    },
    'step-bar': {
      base: {
        backgroundColor: 'var(--skeu-well)',
        boxShadow: groove,
        ':is([data-orientation="horizontal"] *)': {height: '10px', marginBlockEnd: '4px'},
      },
    },
    'calendar-range': {
      base: {
        backgroundColor: 'light-dark(#c5d0da, #5a4c40)',
        // Days are not whole pixels wide, and a hairline would show between two.
        ':not([data-end])': {marginInlineEnd: '-1px'},
      },
    },
    'calendar-day': {selected: {boxShadow: body(true)}},

    // The chosen tab is underlined with one stroke, and no box.
    tab: {selected: {backgroundColor: 'transparent', backgroundImage: 'none', boxShadow: 'none'}},
    'tab-indicator': {base: {height: '5px', borderRadius: '3px'}},

    dialog: {base: board('high')},
    toast: {base: board('high')},
    drawer: {base: {...board('high'), ...bare}},
    'mobile-nav-drawer': {base: board('high')},
    'bottom-sheet': {base: {...board('high'), ...bare}},
    // It covers the top edge, to fade what scrolls under it, so it has the ridge.
    'bottom-sheet-handle': {
      base: {
        backgroundImage: 'var(--skeu-ridge-top), linear-gradient(var(--color-background-surface) 60%, transparent)',
        backgroundRepeat: 'repeat-x, no-repeat',
        backgroundBlendMode: 'hard-light, normal',
      },
    },
    // A menu's popover is the board, so it takes the corners that suit its rows.
    popover: {base: {...board('med'), ':has(> .astryx-dropdown-menu)': {borderRadius: 'calc(var(--radius-element) + var(--spacing-1))'}}},
    'dropdown-menu': {base: {backgroundImage: 'none', boxShadow: 'none'}},
    ...Object.fromEntries(
      ['context-menu', 'selector-popup', 'multi-selector-popup', 'complex-selector-popup', 'typeahead-popup'].map(name => [name, {base: board('med')}]),
    ),
    'hover-card': {base: {...board('med'), backgroundColor: 'var(--color-background-popover)'}},
    // Light paint like the rest, so its words are dark.
    tooltip: {base: {...board('med'), color: 'var(--color-text-primary)', borderRadius: 'var(--radius-element)'}},
    'dropdown-menu-item': {base: {':focus:not([aria-disabled="true"])': laid}},
    'selector-option-row': row,
    // Its tick already says that it is chosen.
    'multi-selector-option': {selected: {boxShadow: 'none'}, highlighted: laid},
    'typeahead-option': row,
    'command-palette-item': {base: {borderRadius: 'var(--radius-element)'}, ...row},
  },

  adaptations: {
    rules: [{when: {motion: 'reduce'}, value: {localTokens: {'--skeu-settle': '0ms'}}}],
  },
});

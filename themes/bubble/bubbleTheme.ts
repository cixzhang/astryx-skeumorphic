import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {cardstockTheme} from 'astryx-skeuomorphic/themes/cardstock';

// `extends` replaces a nested state block whole when the key matches, so these
// spell the same state differently and add to the base's block instead.
// Core marks a finger's press itself, as `:active` can come late or not at all.
const PRESS = ':is(:active,[data-astryx-press="on"]):where(:not(:disabled,[aria-disabled="true"]))';
const OWN = ':is(.astryx-button):where(:not(:disabled,[aria-disabled="true"]))';

/**
 * The look with no WebGL, and for dialogs and menus: a clear skin with a lit
 * top left, a trace of film colour round the rim and a soft cast below.
 * `depth` is how far in from the edge the colour reaches.
 */
const film = (depth: number, isDown = false) =>
  [
    `inset 0 0 0 1px light-dark(#ffffff8c, #ffffff2e)`,
    `inset ${depth / 2}px ${depth / 2}px ${depth}px light-dark(#ffffffb3, #ffffff3d)`,
    `inset ${depth}px -${depth / 2}px ${depth * 2}px light-dark(#c9a25a33, #d9b26a33)`,
    `inset -${depth}px -${depth}px ${depth * 2}px light-dark(#5c78c447, #7d86e04d)`,
    `0 ${isDown ? '1px 3px' : '2px 5px'} light-dark(var(--skeu-cast), #0000)`,
    `0 ${isDown ? '1px 3px' : '4px 10px'} light-dark(#0000, var(--skeu-cast))`,
  ].join(', ');

/** A bubble let go: it overshoots, and rings down over a second or so. */
const WOBBLE = `linear(${Array.from({length: 41}, (_, i) => {
  const t = i / 40;
  return (1 - Math.exp(-5.2 * t) * Math.cos(21 * t) * (1 - t)).toFixed(3);
}).join(', ')})`;
const PRESSED_IN = 'cubic-bezier(0.2, 0.8, 0.3, 1)';

/** Air inside: it spreads sideways as it is pushed down. */
const squash = {
  scale: 'var(--skeu-squash)',
  transform: 'none',
  boxShadow: film(4, true),
  transitionDuration: '120ms',
  transitionTimingFunction: PRESSED_IN,
};
const bubble = {
  // Core rounds only the outer corners of a joined group with this token.
  '--radius-element': '999px',
  boxShadow: film(4),
  transitionProperty: 'scale, box-shadow, background-color, color, opacity',
  // Only the shape rings. Colours that lag behind it look broken.
  transitionDuration: 'var(--skeu-wobble), 160ms, 160ms, 160ms, 160ms',
  transitionTimingFunction: `${WOBBLE}, ease-out, ease-out, ease-out, ease-out`,
  fontWeight: 'var(--font-weight-bold)',
};
const SHINE =
  'radial-gradient(ellipse 22% 16% at 30% 27%, rgb(255 255 255 / 0.95), transparent), radial-gradient(ellipse 12% 9% at 72% 75%, rgb(255 255 255 / 0.6), transparent)';

/** A bubble full of dyed water: light lands low and right, across from the window. */
const DYED = 'radial-gradient(ellipse 60% 55% at 68% 86%, light-dark(#ffffff47, #ffffff1c), transparent)';
/** A dull bead, for faces: lit top left, blue in the shade. */
const ROUNDED = 'inset 2px 2px 5px var(--skeu-light), inset -2px -3px 7px light-dark(#5c78c433, #7d86e04d)';
/** Water lying in a shallow groove, lit along its far wall. */
const GROOVE = 'inset 0 2px 4px var(--skeu-well-shade), 0 1px 0 var(--skeu-light)';
const GLEAM = 'linear-gradient(transparent 12%, rgb(255 255 255 / 0.4) 28%, transparent 44% 60%, rgb(255 255 255 / 0.22) 78%, transparent)';

/**
 * What opens above the page is one thick, clear bubble pressed flat. Its rim
 * is a real edge, `EDGE` wide, that turns through the colours of a film; inside
 * it the skin curves away for a few pixels. Text has the level middle.
 */
const EDGE = '1.5px';
const RIM = `conic-gradient(from -50deg, ${[
  ['#ffffff', '#c3dde5'], ['#f1e2c2', '#8d8668'], ['#e6cfe0', '#7d6a86'], ['#c9d2ee', '#6272a0'],
  ['#bfe3e6', '#578f9c'], ['#f3ead0', '#928d72'], ['#ddd3ee', '#75709a'], ['#ffffff', '#c3dde5'],
].map(([light, dark]) => `light-dark(${light}, ${dark})`).join(', ')})`;
const HEADROOM = 'linear-gradient(light-dark(#ffffff8c, #ffffff14), transparent 46px)';
const TINT =
  'linear-gradient(135deg, light-dark(#d3ebe666, #2f6a6433), transparent 45%, light-dark(#d5d6f05c, #46507a2e))';
/** Dyed right through, it keeps its colour, and the white words on it. */
const DYED_TINT = 'linear-gradient(#ffffff12, transparent 60%), linear-gradient(135deg, transparent 60%, #ffffff14)';
/** By day everything floats low, so its shadow is close and clean. */
const CAST = {
  near: '0 4px 14px -2px light-dark(#0a3f5a47, #0000), 0 10px 24px -6px light-dark(#0000, #0000008c)',
  far: '0 12px 34px -6px light-dark(#0a3f5a66, #0000), 0 26px 60px -12px light-dark(#0000, #000000b3)',
};
const glassShadow = (depth: 'near' | 'far') => [
  'inset 1px 1px 1px light-dark(#ffffff, #ffffff38)',
  'inset -1px -1px 1px light-dark(#ffffffb3, #ffffff14)',
  'inset 5px 6px 10px -4px light-dark(#ffffff, #ffffff2e)',
  'inset 7px -6px 12px -6px light-dark(#cfa65a40, #d9b26a33)',
  'inset -7px -8px 14px -6px light-dark(#5a74c659, #8a93f04d)',
  '0 1px 2px light-dark(#0a4c6b1f, #00000040)',
  CAST[depth],
].join(', ');
/** The rim is opaque, so the face has to be laid over it, inside the edge. */
const glassOf = (face: string, depth: 'near' | 'far', tint = `${HEADROOM}, ${TINT}`) => ({
  border: `${EDGE} solid transparent`,
  backgroundColor: face,
  backgroundImage: `${tint}, linear-gradient(${face}, ${face}), ${RIM}`,
  backgroundOrigin: 'padding-box, padding-box, padding-box, border-box',
  backgroundClip: 'padding-box, padding-box, padding-box, border-box',
  backgroundBlendMode: 'normal',
  boxShadow: glassShadow(depth),
});
const POPOVER_FACE = 'var(--color-background-popover)';
const SHEET_FACE = 'var(--color-background-surface)';
/** Corners that share a centre with what sits `gap` inside the edge. */
const around = (inner: string, gap: string) => `calc(${inner} + ${gap} + ${EDGE})`;
const MENU_CORNER = around('var(--radius-element)', 'var(--spacing-1)');

/**
 * Tick boxes and radios as the scene draws them, for lists, menus and dialogs,
 * where it cannot: a soft hollow, and in it a bubble of dye when it is chosen.
 */
const HOLLOW = {
  // An edge would show as a ring, and keep the shade from reaching the lip.
  '--border-width': '0px',
  backgroundColor: 'var(--skeu-well)',
  backgroundImage: 'none',
  boxShadow: [
    'inset 2px 3px 5px -1px light-dark(#0a4c6b40, #00000080)',
    'inset -1px -2px 4px light-dark(#ffffff80, #ffffff0f)',
    '1px 1px 1px light-dark(#ffffff, #ffffff1a)',
  ].join(', '),
};
const DYE = 'light-dark(#3b6484, #2b6786)';
const DROP = {
  '--border-width': '0px',
  backgroundColor: 'var(--skeu-well)',
  backgroundImage: [
    // The lip of the hollow shows all round it.
    'radial-gradient(closest-side, transparent 88%, var(--skeu-well) 96%)',
    // The window, and the far wall of the bubble showing it again.
    'radial-gradient(ellipse 14% 9% at 31% 27%, light-dark(#5fb4eee6, #45b4eee6) 30%, transparent)',
    'radial-gradient(ellipse 8% 6% at 67% 73%, light-dark(#c3b4e6b3, #a9b4e6b3) 30%, transparent)',
    'radial-gradient(ellipse 44% 30% at 60% 82%, light-dark(#7fbcd640, #7fd0ea40), transparent)',
    `radial-gradient(closest-side, ${DYE} 62%, color-mix(in srgb, ${DYE}, transparent 45%) 78%, transparent 90%)`,
    `conic-gradient(${[
      ['#f3b878', '#b8864e'], ['#d08fae', '#8c5f86'], ['#5f86e6', '#2f74b8'], ['#67c4ee', '#3a9fce'], ['#c5ec9c', '#7fae8c'],
      ['#f2ee86', '#b0b873'], ['#d3f08c', '#94b47c'], ['#6fdcee', '#3aa6cc'], ['#4f94f2', '#2272c4'], ['#a47cc8', '#7a4f90'], ['#f3b878', '#b8864e'],
    ].map(([light, dark]) => `light-dark(${light}, ${dark})`).join(', ')})`,
  ].join(', '),
  backgroundBlendMode: 'normal',
  boxShadow: '-1px -1px 5px light-dark(#0a4c6b2e, #0000004d), 1px 1px 1px light-dark(#ffffff, #ffffff1a), inset 1px 1px 2px light-dark(#0a4c6b40, #00000080)',
};

/** A day held down. Smaller than a button, it has to give more to be seen to. */
const dayHeld = {
  animationName: 'none',
  scale: 'var(--skeu-squash-small)',
  boxShadow: film(3, true),
  transitionDuration: '120ms',
  transitionTimingFunction: PRESSED_IN,
};

/** A row gives under the pointer, and further under a press. */
const dimple = (depth: number) => ({
  backgroundColor: `light-dark(rgb(10 76 107 / ${0.05 + depth * 0.045}), rgb(4 18 26 / ${0.14 + depth * 0.12}))`,
  boxShadow: [
    `inset 1px ${1 + depth}px ${2 + 2 * depth}px light-dark(rgb(10 60 86 / ${0.12 + depth * 0.08}), rgb(0 0 0 / ${0.22 + depth * 0.14}))`,
    'inset -1px -1px 1px light-dark(#ffffffd9, #ffffff1f)',
  ].join(', '),
});
// Doubled to outrank the pointed-at state, whichever comes first.
const ROW_PRESS = ':active:active:where(:not(:disabled,[aria-disabled="true"]))';

/** Soap film and bath water. Buttons are bubbles, and they squash. */
export const bubbleTheme = defineTheme({
  name: 'bubble',
  extends: cardstockTheme,

  palette: themePalette({
    accent: '#1f6a93',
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
    // How a pressed bubble spreads, and how long it rings when let go.
    '--skeu-squash': '1.045 0.88',
    '--skeu-squash-small': '1.18 0.72',
    '--skeu-wobble': '1000ms',

    '--skeu-side-shade': '30%',
    '--skeu-rim-shade': '42%',
    '--skeu-tint': '12%',
    '--skeu-light': ['#ffffff99', '#ffffff1f'],
    '--skeu-key-light': ['#ffffff', '#ffffff80'],
    '--skeu-shade': ['#0a4c6b1f', '#00000040'],
    '--skeu-cast': ['#0a4c6b33', '#00000066'],

    '--skeu-ground-texture': 'none',
    '--skeu-sheet-texture': 'none',
    '--skeu-sheet-sheen': 'linear-gradient(160deg, light-dark(#ffffff66, #ffffff12), transparent 40%)',
    '--skeu-sheet-depth': '0px',
    '--skeu-sheet-side': ['#ffffff00', '#ffffff00'],
    '--skeu-edge': ['#0a4c6b1a', '#ffffff24'],
    '--skeu-score': ['#0a4c6b26', '#00000059'],

    '--skeu-key': ['#eef5f7', '#2b5060'],
    '--skeu-key-texture': 'none',
    '--skeu-key-sheen': 'none',
    '--skeu-key-sheen-down': 'none',
    '--skeu-travel': '0px',
    '--skeu-knob': ['#e8f8ff', '#a8dcf0'],
    '--skeu-knob-scale': '1.4',

    '--skeu-well': ['#d6e8f0', '#0c212b'],
    '--skeu-well-shade': ['#0a4c6b40', '#00000080'],
    '--skeu-well-rim': ['#0a4c6b14', '#ffffff14'],
    '--skeu-groove': '14px',
  },

  tokens: {
    // Quicksand is thin at 400.
    '--font-weight-normal': '500',
    '--color-background-body': ['#e8f3f8', '#14272f'],
    '--color-background-surface': ['#fafdfd', '#1b3b48'],
    '--color-background-card': ['#fdfefed9', '#1b3b48b8'],
    // Toasts and tooltips are the same film as the rest, not its opposite.
    '--color-background-inverted': ['#fbfdfe', '#214452'],
    '--color-background-error-inverted': ['#a83a34', '#8c3a35'],
    // The page seen through deeper water, not through grey.
    '--color-overlay': ['#0c303f75', '#030c11b3'],
    '--color-background-popover': ['#fbfdfe', '#214452'],
    '--color-background-muted': ['#d6e8f0', '#0c212b'],
    '--color-text-primary': ['#0b2c3d', '#f2fbff'],
    '--color-text-secondary': ['#35566a', '#c8e4ef'],
    // Deep enough in the dark to read as dyed water with light words on it.
    '--color-accent': ['#195c82', '#2c7698'],
    '--focus-outline-color': 'var(--color-text-accent)',
    '--color-on-accent': ['#ffffff', '#ffffff'],
    '--color-error': ['#a83a34', '#a34740'],
    '--color-on-error': ['#ffffff', '#ffffff'],
    '--color-text-accent': ['#12507a', '#aee2f4'],
    '--color-border': ['#0a4c6b26', '#ffffff29'],
    '--color-border-control': ['#5b8ba0', '#6ea6bd'],
    '--size-element-md': '36px',
    '--radius-inner': '10px',
    '--radius-element': '18px',
    // A control's radius plus the card's padding, so corners share a centre.
    '--radius-container': '34px',
    '--shadow-low':
      'inset 1px 1px 3px light-dark(#ffffffcc, #ffffff33), inset -2px -2px 6px light-dark(#5c78c42e, #7d86e033), 0 2px 8px light-dark(#0a4c6b2b, #0000), 0 10px 26px light-dark(#0000, #00000066)',
    '--shadow-med':
      'inset 1px 1px 3px light-dark(#ffffffcc, #ffffff33), inset -2px -2px 6px light-dark(#5c78c42e, #7d86e033), 0 4px 14px light-dark(#0a4c6b38, #0000), 0 16px 36px light-dark(#0000, #00000080)',
    '--shadow-high':
      'inset 1px 1px 3px light-dark(#ffffffcc, #ffffff33), inset -2px -2px 6px light-dark(#5c78c42e, #7d86e033), 0 8px 26px light-dark(#0a4c6b47, #0000), 0 30px 70px light-dark(#0000, #000000a6)',
  },

  components: {
    button: {base: {...bubble, [PRESS]: squash}},
    'toggle-button': {
      base: {[OWN]: bubble, [OWN + PRESS]: squash},
      // Latched: it holds the same coloured liquid a primary button does.
      'isPressed:true': {
        [OWN]: {
          backgroundColor: 'var(--color-accent)',
          color: 'var(--color-on-accent)',
          fontWeight: 'var(--font-weight-bold)',
          boxShadow: film(4, true),
          transform: 'none',
        },
        [`${OWN}:hover`]: {
          backgroundColor: 'var(--color-accent)',
          boxShadow: film(4, true),
          transform: 'none',
        },
      },
    },
    // The page you are on is one round bubble.
    'pagination-item': {base: {minWidth: 'var(--size-element-md)'}, selected: {boxShadow: film(4)}},

    // ---- Above the page -----------------------------------------------------
    // The scene cannot reach these, so all of it is CSS, there from frame one.
    dialog: {base: glassOf(SHEET_FACE, 'far')},
    drawer: {
      base: {
        ...glassOf(SHEET_FACE, 'far'),
        // Core repaints the scrolling area flat, which would cover the skin.
        ':is(*) > div': {backgroundColor: 'transparent'},
      },
      'side:start': {borderInlineStartWidth: '0', borderStartEndRadius: 'var(--radius-container)', borderEndEndRadius: 'var(--radius-container)'},
      'side:end': {borderInlineEndWidth: '0', borderStartStartRadius: 'var(--radius-container)', borderEndStartRadius: 'var(--radius-container)'},
    },
    'bottom-sheet': {
      base: {
        ...glassOf(SHEET_FACE, 'far'),
        borderBlockEndWidth: '0',
        ':is(*) > div': {backgroundColor: 'transparent'},
      },
    },
    'mobile-nav-drawer': {base: glassOf(SHEET_FACE, 'far')},
    // A groove to hold it by.
    'bottom-sheet-handle': {base: {'::before': {backgroundColor: 'var(--skeu-well)', boxShadow: GROOVE}}},
    popover: {
      base: {
        ...glassOf(POPOVER_FACE, 'near'),
        borderRadius: around('calc(var(--size-element-md) / 2)', 'var(--spacing-3)'),
        // Round a menu it hugs the rows instead.
        ':has(> .astryx-dropdown-menu)': {borderRadius: MENU_CORNER},
      },
    },
    'hover-card': {
      base: {...glassOf(POPOVER_FACE, 'near'), borderRadius: around('calc(var(--size-element-md) / 2)', 'var(--spacing-3)')},
    },
    'context-menu': {base: {...glassOf(POPOVER_FACE, 'near'), borderRadius: MENU_CORNER}},
    // The popover or bottom sheet around it is the glass.
    'dropdown-menu': {
      base: {backgroundColor: 'transparent', backgroundImage: 'none', boxShadow: 'none'},
      'presentation:popover': {borderRadius: `calc(${MENU_CORNER} - ${EDGE})`},
    },
    'selector-popup': {base: {...glassOf(POPOVER_FACE, 'near'), borderRadius: MENU_CORNER}},
    'multi-selector-popup': {base: {...glassOf(POPOVER_FACE, 'near'), borderRadius: MENU_CORNER}},
    'complex-selector-popup': {base: glassOf(POPOVER_FACE, 'near')},
    'typeahead-popup': {base: {...glassOf(POPOVER_FACE, 'near'), borderRadius: MENU_CORNER}},
    'dropdown-menu-item': {base: {':focus': dimple(0), [ROW_PRESS]: dimple(2)}},
    'selector-option-row': {selected: dimple(0), highlighted: dimple(0), base: {[ROW_PRESS]: dimple(2)}},
    'multi-selector-option': {selected: dimple(0), highlighted: dimple(0), base: {[ROW_PRESS]: dimple(2)}},
    'typeahead-option': {highlighted: dimple(0), base: {[ROW_PRESS]: dimple(2)}},
    'selector-check': {base: {color: 'var(--color-text-accent)'}},
    tooltip: {
      base: {
        ...glassOf(POPOVER_FACE, 'near'),
        // Core writes in the opposite of the page's colours, and this is not.
        color: 'var(--color-text-primary)',
        borderRadius: '18px',
      },
    },
    toast: {
      'type:info': glassOf(POPOVER_FACE, 'near'),
      'type:error': {
        ...glassOf('var(--color-background-error-inverted)', 'near', DYED_TINT),
        boxShadow: [
          'inset 1px 1px 1px #ffffff66',
          'inset 4px 5px 9px -5px #ffffff80',
          'inset -5px -6px 12px -6px #ffc9a94d',
          CAST.near,
        ].join(', '),
      },
    },

    // What you say is dyed; what you hear is clear.
    'chat-message-bubble': {
      'variant:filled': {
        '--skeu-face': 'var(--skeu-key)',
        backgroundColor: 'var(--skeu-face)',
        backgroundImage: 'none',
        borderRadius: '24px',
        boxShadow: film(5),
      },
      'variant:filled+sender:user': {
        '--skeu-face': 'var(--color-accent)',
        backgroundImage: DYED,
        color: 'var(--color-on-accent)',
        '--color-text-primary': 'var(--color-on-accent)',
      },
    },
    'chat-composer': {
      base: {
        boxShadow: 'none',
        ':is(*) > [data-astryx-field-frame]': {backgroundColor: 'var(--skeu-well)', boxShadow: GROOVE},
      },
    },
    'step-bar': {
      base: {
        backgroundColor: 'var(--skeu-well)',
        boxShadow: GROOVE,
        '::before': {backgroundImage: GLEAM},
        ':is([data-orientation="horizontal"] *)': {height: '10px', marginBlockEnd: '4px'},
      },
    },
    // The days between are a groove of thin dye, and the ends float in it.
    'calendar-range': {
      base: {
        backgroundColor: 'light-dark(#cadfe7, #2a5567)',
        backgroundImage: 'linear-gradient(var(--skeu-well-shade), transparent 28% 86%, var(--skeu-light))',
        // Days are not whole pixels wide, and a hairline would show between two.
        ':not([data-end])': {marginInlineEnd: '-1px'},
      },
    },
    'calendar-day': {
      base: {
        transitionProperty: 'scale, background-color, box-shadow, color',
        transitionDuration: 'var(--skeu-wobble), 160ms, 160ms, 160ms',
        transitionTimingFunction: `${WOBBLE}, ease-out, ease-out, ease-out`,
        [PRESS]: dayHeld,
      },
      selected: {
        // Blown the moment it is chosen, by a key or a finger, so it lands
        // ringing. The swizzled AppShell holds the keyframes.
        animation: `skeu-blow var(--skeu-wobble) ${WOBBLE}`,
        [PRESS]: dayHeld,
        // A shade deeper in the dark, as so small a bubble is mostly highlight.
        '--skeu-face': 'light-dark(var(--color-accent), #26698a)',
        backgroundImage: `radial-gradient(ellipse 24% 13% at 32% 15%, rgb(255 255 255 / 0.85), transparent), ${DYED}`,
        backgroundBlendMode: 'normal',
        boxShadow: film(3),
      },
    },
    'slider-thumb': {base: {backgroundImage: SHINE, backgroundBlendMode: 'normal', boxShadow: film(3)}},
    'switch-thumb': {base: {backgroundImage: SHINE, backgroundBlendMode: 'normal', boxShadow: film(3)}},
    'segmented-control': {base: {borderRadius: '999px'}},
    'segmented-control-item': {
      base: {borderRadius: '999px'},
      selected: {boxShadow: film(3)},
    },
    'checkbox-indicator': {base: {...HOLLOW, borderRadius: '50%'}, checked: DROP, 'checked:indeterminate': DROP},
    'radio-indicator': {base: HOLLOW, checked: DROP},
    // Labels, not controls: clear, still and quiet beside the bubbles.
    token: {base: {borderRadius: '999px', boxShadow: 'inset 0 0 0 1px var(--skeu-light)'}},
    badge: {base: {borderRadius: '999px', boxShadow: 'inset 0 0 0 1px var(--skeu-light)'}},
    // The bubble has no thick lower wall to make room for.
    'kbd-key': {base: {borderRadius: '999px', borderWidth: '0', paddingInline: '7px'}},
    'status-dot': {base: {backgroundImage: 'none', boxShadow: 'none'}},
    avatar: {base: {borderRadius: '50%', boxShadow: ROUNDED}},
    'avatar-group-overflow': {base: {boxShadow: ROUNDED}},
    // The strip's edge is a fold in the water: a fine shade, lit just below.
    'tab-list': {
      base: {
        backgroundImage: 'linear-gradient(var(--skeu-score), var(--skeu-score)), linear-gradient(var(--skeu-light), var(--skeu-light))',
        backgroundPosition: '0 calc(100% - 1px), 0 100%',
      },
    },
    // The chosen tab is only a wet line; a second box would crowd the film.
    tab: {selected: {backgroundColor: 'transparent', backgroundImage: 'none', boxShadow: 'none'}},
    'tab-indicator': {base: {backgroundColor: 'var(--color-text-accent)', height: '3px', borderRadius: '3px'}},
    'progress-bar-fill': {
      base: {
        borderRadius: '999px',
        backgroundImage: GLEAM,
        boxShadow: 'none',
      },
    },
  },

  adaptations: {
    rules: [{when: {motion: 'reduce'}, value: {localTokens: {'--skeu-squash': '1 1', '--skeu-squash-small': '1 1', '--skeu-wobble': '0ms'}}}],
  },
});

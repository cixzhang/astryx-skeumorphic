import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {defineSyntaxTheme} from '@astryxdesign/core/theme/syntax';
import {cardstockTheme} from 'astryx-skeuomorphic/themes/cardstock/base';
import {dataColors} from 'astryx-skeuomorphic/themes/cardstock/dataColors';
import {bubbleIndicators} from './indicators.js';
import {marks, steps} from './marks.js';

// `extends` replaces a nested state block whole when the key matches, so these
// spell the same state differently and add to the base's block instead.
// Core marks a finger's press itself, as `:active` can come late or not at all.
const PRESS = ':is(:active,[data-astryx-press="on"]):where(:not(:disabled,[aria-disabled="true"]))';
/** Off, and not only while it loads. */
const OFF = ':is(:disabled,[aria-disabled="true"]):where(:not([aria-busy="true"]))';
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
const ROUNDED = 'inset 2px 2px 5px var(--skeu-glint), inset -2px -3px 7px light-dark(#5c78c433, #7d86e04d)';
/** Water lying in a shallow groove, lit along its far wall. */
const GROOVE = 'inset 0 2px 4px var(--skeu-well-shade), 0 1px 0 var(--skeu-glint)';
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
  'linear-gradient(135deg, light-dark(#e6efee66, #4a55541f), transparent 45%, light-dark(#dfe0ee5c, #4d50662e))';
/** Dyed right through, it keeps its colour, and the white words on it. */
const DYED_TINT = 'linear-gradient(#ffffff12, transparent 60%), linear-gradient(135deg, transparent 60%, #ffffff14)';
/** By day everything floats low, so its shadow is close and clean. */
const CAST = {
  near: '0 4px 14px -2px light-dark(#25343c47, #0000), 0 10px 24px -6px light-dark(#0000, #0000008c)',
  far: '0 12px 34px -6px light-dark(#25343c66, #0000), 0 26px 60px -12px light-dark(#0000, #000000b3)',
};
const glassShadow = (depth: 'near' | 'far') => [
  'inset 1px 1px 1px light-dark(#ffffff, #ffffff38)',
  'inset -1px -1px 1px light-dark(#ffffffb3, #ffffff14)',
  'inset 5px 6px 10px -4px light-dark(#ffffff, #ffffff2e)',
  'inset 7px -6px 12px -6px light-dark(#cfa65a40, #d9b26a33)',
  'inset -7px -8px 14px -6px light-dark(#5a74c659, #8a93f04d)',
  '0 1px 2px light-dark(#25343c1f, #00000040)',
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
    'inset 2px 3px 5px -1px light-dark(#25343c40, #00000080)',
    'inset -1px -2px 4px light-dark(#ffffff80, #ffffff0f)',
    '1px 1px 1px light-dark(#ffffff, #ffffff1a)',
  ].join(', '),
};
/** A small one may stand on a panel as dark as itself, so after dark its far side catches more light. */
const SMALL = {
  boxShadow: [
    'inset 2px 3px 5px -1px light-dark(#25343c40, #00000080)',
    'inset -1px -2px 4px light-dark(#ffffff80, #dbe8f04d)',
    'inset 0 0 0 20px light-dark(#0000, #c8d6de1c)',
    '1px 1px 1px light-dark(#ffffff, #ffffff33)',
  ].join(', '),
};
const DYE = 'light-dark(#50606b, #566771)';
const DROP = {
  '--border-width': '0px',
  backgroundColor: 'var(--skeu-well)',
  backgroundImage: [
    // The lip of the hollow shows all round it.
    'radial-gradient(closest-side, transparent 88%, var(--skeu-well) 96%)',
    // The window, and the far wall of the bubble showing it again.
    'radial-gradient(ellipse 14% 9% at 31% 27%, light-dark(#5fb4eee6, #45b4eee6) 30%, transparent)',
    'radial-gradient(ellipse 8% 6% at 67% 73%, light-dark(#c3b4e6b3, #a9b4e6b3) 30%, transparent)',
    'radial-gradient(ellipse 44% 30% at 60% 82%, light-dark(#c3d2da40, #b9cad340), transparent)',
    `radial-gradient(closest-side, ${DYE} 62%, color-mix(in srgb, ${DYE}, transparent 45%) 78%, transparent 90%)`,
    `conic-gradient(${[
      ['#f3b878', '#b8864e'], ['#d08fae', '#8c5f86'], ['#5f86e6', '#2f74b8'], ['#67c4ee', '#3a9fce'], ['#c5ec9c', '#7fae8c'],
      ['#f2ee86', '#b0b873'], ['#d3f08c', '#94b47c'], ['#6fdcee', '#3aa6cc'], ['#4f94f2', '#2272c4'], ['#a47cc8', '#7a4f90'], ['#f3b878', '#b8864e'],
    ].map(([light, dark]) => `light-dark(${light}, ${dark})`).join(', ')})`,
  ].join(', '),
  backgroundBlendMode: 'normal',
  boxShadow: '-1px -1px 5px light-dark(#25343c2e, #0000004d), 1px 1px 1px light-dark(#ffffff, #ffffff1a), inset 1px 1px 2px light-dark(#25343c40, #00000080)',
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
  backgroundColor: `light-dark(rgb(37 52 60 / ${0.05 + depth * 0.045}), rgb(0 0 0 / ${0.14 + depth * 0.12}))`,
  boxShadow: [
    `inset 1px ${1 + depth}px ${2 + 2 * depth}px light-dark(rgb(37 52 60 / ${0.12 + depth * 0.08}), rgb(0 0 0 / ${0.22 + depth * 0.14}))`,
    'inset -1px -1px 1px light-dark(#ffffffd9, #ffffff1f)',
  ].join(', '),
});
// Doubled to outrank the pointed-at state, whichever comes first.
const ROW_PRESS = ':active:active:where(:not(:disabled,[aria-disabled="true"]))';

/** Names of colours are kept to a hint, so the film has the only real colour. */
const hints = Object.fromEntries(
  Object.entries({
    blue: ['#0a4a9e', '#a9cdff'], cyan: ['#07505f', '#a0e6f5'], gray: ['#3c474d', '#ced5d9'], green: ['#09541f', '#b4f0b4'],
    orange: ['#7a3200', '#ffcfa3'], pink: ['#8a0f63', '#ffc2e6'], purple: ['#3e0697', '#d3d1ff'], red: ['#8c1610', '#ffc4bc'],
    teal: ['#08504c', '#8deee2'], yellow: ['#5e4300', '#ffe08a'],
  }).map(([name, [light, dark]]) => [
    `--color-text-${name}`,
    `color-mix(in oklab, light-dark(${light}, ${dark}) 40%, var(--color-text-primary))`,
  ]),
);

const HINT_EDGE = 'inset 0 0 0 1px color-mix(in srgb, currentColor 16%, transparent)';

/** Soap film and bath water. Buttons are bubbles, and they squash. */
export const bubbleTheme = defineTheme({
  name: 'bubble',
  extends: cardstockTheme,
  indicators: bubbleIndicators,

  palette: themePalette({
    accent: '#566874',
    neutral: '#6c7377',
    recipe: 'astryx-oklch-v2',
  }),

  typography: {
    scale: {base: 15, ratio: 1.22},
    body: {family: 'Quicksand', fallbacks: 'ui-rounded, system-ui, sans-serif', weight: 'medium'},
    heading: {family: 'Quicksand', fallbacks: 'ui-rounded, system-ui, sans-serif', weight: 'bold'},
  },
  motion: {fast: 260, medium: 420, slow: 900, ratio: 0.75, character: 'expressive'},

  // Four inks for code, on a well. The rest is in the theme's text colours.
  syntax: defineSyntaxTheme({
    name: 'bubble',
    tokens: {
      keyword: ['#653b78', '#d3b1e6'],
      tag: ['#653b78', '#d3b1e6'],
      string: ['#1b5955', '#9bd6d0'],
      number: ['#823a56', '#f0b3c6'],
      constant: ['#823a56', '#f0b3c6'],
      function: ['#2b507f', '#a9c9f0'],
      type: ['#2b507f', '#a9c9f0'],
      attribute: ['#2b507f', '#a9c9f0'],
      variable: 'var(--color-text-primary)',
      property: 'var(--color-text-primary)',
      operator: 'var(--color-text-secondary)',
      punctuation: 'var(--color-text-secondary)',
      comment: 'var(--color-text-secondary)',
      background: 'var(--skeu-well)',
    },
  }),

  localTokens: {
    // How a pressed bubble spreads, and how long it rings when let go.
    '--skeu-squash': '1.045 0.88',
    '--skeu-squash-small': '1.18 0.72',
    '--skeu-wobble': '1000ms',

    '--skeu-side-shade': '30%',
    '--skeu-rim-shade': '42%',
    '--skeu-tint': '6%',
    '--skeu-glint': ['#ffffff99', '#ffffff1f'],
    '--skeu-key-light': ['#ffffff', '#ffffff80'],
    '--skeu-shade': ['#25343c1f', '#00000040'],
    '--skeu-cast': ['#25343c33', '#00000066'],

    '--skeu-ground-texture': 'none',
    '--skeu-sheet-texture': 'none',
    '--skeu-sheet-sheen': 'linear-gradient(160deg, light-dark(#ffffff66, #ffffff12), transparent 40%)',
    '--skeu-sheet-depth': '0px',
    '--skeu-sheet-side': ['#ffffff00', '#ffffff00'],
    '--skeu-edge': ['#25343c1a', '#ffffff24'],
    '--skeu-score': ['#25343c26', '#00000059'],

    '--skeu-key': ['#f3f5f6', '#3a3e41'],
    '--skeu-key-texture': 'none',
    '--skeu-key-sheen': 'none',
    '--skeu-key-sheen-down': 'none',
    '--skeu-travel': '0px',
    '--skeu-knob': ['#f4f7f8', '#c9d2d6'],
    '--skeu-knob-scale': '1.4',

    '--skeu-well': ['#e3e7e9', '#101213'],
    '--skeu-well-shade': ['#25343c40', '#00000080'],
    '--skeu-well-rim': ['#25343c14', '#ffffff14'],
    '--skeu-groove': '14px',

    // The smoke in a coloured card. The film is brighter than any of them.
    '--skeu-smoke-blue': ['#a3bfdc', '#5f7f9f'],
    '--skeu-smoke-cyan': ['#9cc7d2', '#54848f'],
    '--skeu-smoke-green': ['#a9c9ad', '#5f8767'],
    '--skeu-smoke-orange': ['#e3bd9c', '#97704f'],
    '--skeu-smoke-pink': ['#dbb0ca', '#8f6480'],
    '--skeu-smoke-purple': ['#bdb2dc', '#75699a'],
    '--skeu-smoke-red': ['#dfaca7', '#955f5a'],
    '--skeu-smoke-teal': ['#9ecac4', '#53877f'],
    '--skeu-smoke-yellow': ['#e0cb95', '#8d7a4c'],
  },

  tokens: {
    ...dataColors(0.105, 0, {blue: [240, 0.09, 0.52, 0.66], orange: [36, 0.1, 0.66, 0.84]}),
    '--color-text-success': ['#2f6a5c', '#8fc9b8'],
    '--color-icon-primary': 'var(--color-text-primary)',
    '--color-text-warning': ['#6d5d38', '#dccb98'],
    '--color-icon-warning': ['#a87f1f', '#e0c47a'],
    '--color-text-error': ['#8a4340', '#f0bdb6'],
    '--color-success': ['#357363', '#357363'],
    '--color-warning': ['#c9ae68', '#cdb46f'],
    ...hints,
    // Quicksand is thin at 400.
    '--font-weight-normal': '500',
    '--color-background-body': ['#f2f4f5', '#17191a'],
    '--color-background-surface': ['#fcfdfd', '#26292b'],
    '--color-background-card': ['#fefefed9', '#282b2db8'],
    // Toasts and tooltips are the same film as the rest, not its opposite.
    '--color-background-inverted': ['#fcfdfd', '#2d3133'],
    '--color-background-error-inverted': ['#94443f', '#7d403c'],
    // The page seen through deeper water, not through grey.
    '--color-overlay': ['#23292d73', '#050607b3'],
    '--color-background-popover': ['#fcfdfd', '#2d3133'],
    '--color-background-muted': ['#e3e7e9', '#101213'],
    '--color-text-primary': ['#1b2327', '#f5f7f8'],
    '--color-text-secondary': ['#4a555b', '#c6cdd1'],
    // Deep enough in the dark to read as dyed water with light words on it.
    '--color-accent': ['#475761', '#4e5f69'],
    '--focus-outline-color': 'var(--color-text-accent)',
    '--color-on-accent': ['#ffffff', '#ffffff'],
    '--color-error': ['#8d4541', '#87504c'],
    '--color-on-error': ['#ffffff', '#ffffff'],
    '--color-on-warning-muted': ['#4f4631', '#e6dab4'],
    '--color-text-accent': ['#34444e', '#d0dce2'],
    '--color-border': ['#25343c26', '#ffffff29'],
    '--color-border-control': ['#869299', '#7b878d'],
    '--size-element-md': '36px',
    '--radius-inner': '10px',
    '--radius-element': '18px',
    // A control's radius plus the card's padding, so corners share a centre.
    '--radius-container': '34px',
    '--shadow-low':
      'inset 1px 1px 3px light-dark(#ffffffcc, #ffffff33), inset -2px -2px 6px light-dark(#5c78c42e, #7d86e033), 0 2px 8px light-dark(#25343c2b, #0000), 0 10px 26px light-dark(#0000, #00000066)',
    '--shadow-med':
      'inset 1px 1px 3px light-dark(#ffffffcc, #ffffff33), inset -2px -2px 6px light-dark(#5c78c42e, #7d86e033), 0 4px 14px light-dark(#25343c38, #0000), 0 16px 36px light-dark(#0000, #00000080)',
    '--shadow-high':
      'inset 1px 1px 3px light-dark(#ffffffcc, #ffffff33), inset -2px -2px 6px light-dark(#5c78c42e, #7d86e033), 0 8px 26px light-dark(#25343c47, #0000), 0 30px 70px light-dark(#0000, #000000a6)',
  },

  components: {
    ...marks,
    'step-indicator': {base: {color: 'var(--color-text-accent)', ...steps}},
    button: {
      base: {...bubble, [PRESS]: squash},
      // Faded, it lets the page through, so its words take the page's ink.
      'variant:primary': {[OFF]: {color: 'var(--color-text-primary)'}},
      'variant:destructive': {[OFF]: {color: 'var(--color-text-primary)'}},
    },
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
    // Only words, with nothing round them to leave room for.
    'field-status': {'variant:attached': {paddingBlockEnd: '0'}, 'variant:detached': {paddingBlock: 'var(--spacing-1) 0'}},
    'chat-message-bubble': {
      'variant:filled': {
        '--skeu-face': 'var(--skeu-key)',
        backgroundColor: 'var(--skeu-face)',
        backgroundImage: 'none',
        borderRadius: '24px',
        boxShadow: film(5),
      },
      'variant:filled+sender:user': {
        // A long message in full ink would be the heaviest thing on the page.
        '--skeu-face': 'light-dark(#ccd4d8, #4a5963)',
        backgroundImage: DYED,
        color: 'var(--color-text-primary)',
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
        backgroundColor: 'light-dark(#d9dfe2, #41494e)',
        backgroundImage: 'linear-gradient(var(--skeu-well-shade), transparent 28% 86%, var(--skeu-glint))',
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
        // ringing. The look holds the keyframes.
        animation: `skeu-blow var(--skeu-wobble) ${WOBBLE}`,
        [PRESS]: dayHeld,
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
    'checkbox-indicator': {base: {...HOLLOW, ...SMALL, borderRadius: '50%'}, checked: DROP, 'checked:indeterminate': DROP},
    'radio-indicator': {base: {...HOLLOW, ...SMALL}, checked: DROP},
    // Labels, not controls: clear, still and quiet beside the bubbles.
    token: {base: {borderRadius: '999px', boxShadow: HINT_EDGE}},
    badge: {base: {borderRadius: '999px', boxShadow: HINT_EDGE}},
    // The bubble has no thick lower wall to make room for.
    'kbd-key': {base: {borderRadius: '999px', borderWidth: '0', paddingInline: '7px'}},
    'status-dot': {base: {backgroundImage: 'none', boxShadow: 'none'}},
    avatar: {base: {borderRadius: '50%', boxShadow: ROUNDED}},
    'avatar-group-overflow': {base: {boxShadow: ROUNDED}},
    // The strip's edge is a fold in the water: a fine shade, lit just below.
    'tab-list': {
      base: {
        backgroundImage: 'linear-gradient(var(--skeu-score), var(--skeu-score)), linear-gradient(var(--skeu-glint), var(--skeu-glint))',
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

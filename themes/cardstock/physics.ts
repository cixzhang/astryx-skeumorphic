/**
 * The physics every skeuomorphic theme shares.
 *
 * One lamp hangs above the page, so top edges catch light and bottom edges
 * fall into shade. From that, a control is one of four things:
 *
 *   sheet  lies on the page: cards, dialogs, menus
 *   key    stands proud of it and travels when pressed: buttons, thumbs
 *   well   is cut into it: fields, tracks, checkboxes
 *   line   is scored into it: dividers
 *
 * Nothing here names a material. Colour, texture and depth come from the
 * `--skeu-*` local tokens, so a new material is a set of token values.
 */
import type {ComponentStyleMap, StyleOverrides} from '@astryxdesign/core/theme';

type Style = StyleOverrides;

const ENABLED = ':where(:not(:disabled,[aria-disabled="true"]))';
const DISABLED = ':is(:disabled,[aria-disabled="true"])';

/** The shaded side wall of a raised part, mixed from its own face colour. */
const SIDE = 'color-mix(in oklab, var(--skeu-face), black var(--skeu-side-shade))';
const RIM = 'color-mix(in oklab, var(--skeu-face), black var(--skeu-rim-shade))';

/**
 * Up and down use the same number of shadows in the same order, so the browser
 * can interpolate between them: the wall shortens while the face drops onto it.
 */
const keyShadow = (travel: string, isDown: boolean) =>
  [
    `inset 0 1px 0 ${isDown ? 'transparent' : 'var(--skeu-key-light)'}`,
    `inset 0 ${isDown ? '2px 4px' : '-1px 1px'} var(--skeu-shade)`,
    `0 0 0 1px ${RIM}`,
    `0 ${isDown ? '0px' : travel} 0 1px ${SIDE}`,
    `0 ${isDown ? '1px' : `calc(${travel} + 2px)`} ${isDown ? '1px' : `calc(${travel} + 3px)`} 0 var(--skeu-cast)`,
  ].join(', ');

const TRAVEL = 'var(--skeu-travel)';

const faceUp = {
  backgroundColor: 'var(--skeu-face)',
  backgroundImage: 'var(--skeu-key-sheen), var(--skeu-key-texture)',
  backgroundBlendMode: 'normal, hard-light',
};
const faceDown = {
  backgroundImage: 'var(--skeu-key-sheen-down), var(--skeu-key-texture)',
};

const pressedKey = {
  ...faceDown,
  boxShadow: keyShadow(TRAVEL, true),
  transform: `translateY(${TRAVEL})`,
};

const key: Style = {
  ...faceUp,
  boxShadow: keyShadow(TRAVEL, false),
  transform: 'translateY(0)',
  transitionProperty: 'transform, box-shadow, background-color, color, opacity',
  ':hover': {backgroundColor: 'color-mix(in oklab, var(--skeu-face), white 10%)'},
  [`:active${ENABLED}`]: pressedKey,
  // A disabled key has no travel left in it.
  [DISABLED]: {
    ...faceUp,
    boxShadow: `inset 0 1px 0 transparent, inset 0 0 0 transparent, 0 0 0 1px ${RIM}`,
    transform: 'none',
  },
};

/** A key with no housing: flat until touched, then it dents the surface. */
const softKey: Style = {
  backgroundColor: 'transparent',
  backgroundImage: 'none',
  boxShadow: 'none',
  transform: 'none',
  ':hover': {
    backgroundColor: 'var(--color-overlay-hover)',
    boxShadow: 'inset 0 1px 0 var(--skeu-glint), 0 0 0 1px var(--skeu-edge)',
  },
  [`:active${ENABLED}`]: {
    backgroundColor: 'var(--color-overlay-pressed)',
    backgroundImage: 'none',
    boxShadow: 'inset 0 2px 4px var(--skeu-shade), 0 1px 0 var(--skeu-glint)',
    transform: 'none',
  },
  [DISABLED]: {backgroundColor: 'transparent', backgroundImage: 'none', boxShadow: 'none'},
};

/**
 * ToggleButton renders a ghost Button, so its rules need one more class than
 * the ghost variant's to win.
 */
const asOwnButton = (style: Style): Style => {
  const own = ':is(.astryx-button)';
  const resting: Record<string, string> = {};
  const nested: Style = {};
  for (const [name, value] of Object.entries(style)) {
    if (typeof value === 'string') {
      resting[name] = value;
    } else {
      nested[own + name] = value;
    }
  }
  return {[own]: resting, ...nested};
};

/** A thumb or knob: rides in a groove, so it has rim and cast but no travel. */
const knob: Style = {
  ...faceUp,
  boxShadow: [
    'inset 0 1px 0 var(--skeu-key-light)',
    'inset 0 -2px 2px var(--skeu-shade)',
    `0 0 0 1px ${RIM}`,
    '0 2px 3px var(--skeu-cast)',
    '0 5px 7px var(--skeu-cast)',
  ].join(', '),
};

const WELL_SHADOW = [
  'inset 0 2px 4px var(--skeu-well-shade)',
  'inset 0 0 0 1px var(--skeu-well-rim)',
  '0 1px 0 var(--skeu-glint)',
].join(', ');

const well: Style = {
  backgroundColor: 'var(--skeu-well)',
  boxShadow: WELL_SHADOW,
};

/**
 * Forced colours drop backgrounds and shadows, and Slider is made of nothing
 * else. They also paint every outline, so this one shows there and only there.
 */
const contrastEdge: Style = {outline: '2px solid transparent'};

/**
 * A day's cell can be wider and taller than its round marker. The band is as
 * tall as the marker, and stops at the first and last ones, not at the edges of
 * their cells.
 */
const MARKER_EDGE = 'calc(50% - var(--size-element-sm) / 2)';
const rangeBand = {
  base: {top: MARKER_EDGE, bottom: MARKER_EDGE},
  start: {insetInlineStart: MARKER_EDGE},
  end: {insetInlineEnd: MARKER_EDGE},
};

const field: Style = {
  ...well,
  ':focus-within': {
    boxShadow: `${WELL_SHADOW}, 0 0 0 3px color-mix(in oklab, var(--color-accent), transparent 65%)`,
  },
};

const tokenInField = {borderRadius: 'max(0px, calc(var(--radius-element) - 4px))'};

const sheetFace = {
  backgroundImage: 'var(--skeu-sheet-sheen), var(--skeu-sheet-texture)',
  backgroundBlendMode: 'normal, hard-light',
};

const SHEET_EDGE = [
  'inset 0 1px 0 var(--skeu-glint)',
  '0 var(--skeu-sheet-depth) 0 var(--skeu-sheet-side)',
];
const sheetShadow = (level: 'low' | 'med' | 'high') =>
  [...SHEET_EDGE, `var(--shadow-${level})`].join(', ');

/** What a sheet tells the parts on it about the surface under them. */
const surface = {
  '--skeu-surface': 'var(--color-background-card)',
  '--skeu-surface-texture': 'var(--skeu-sheet-texture)',
};

const sheet: Style = {...sheetFace, ...surface, boxShadow: sheetShadow('low')};
const flat = {backgroundImage: 'none', boxShadow: 'none'};

const cardVariants: Record<string, Style> = {
  'elevation:med': {boxShadow: sheetShadow('med')},
  'elevation:high': {boxShadow: sheetShadow('high')},
  'variant:transparent': flat,
  // A muted card is not a second sheet but a tray cut into the page.
  'variant:muted': {...well, backgroundImage: 'none'},
  // Astryx picks quieter text for each tint from the flat colour alone. The
  // sheen over it costs contrast, so take it from the main text instead.
  ...Object.fromEntries(
    ['blue', 'cyan', 'gray', 'green', 'orange', 'pink', 'purple', 'red', 'teal', 'yellow'].map(name => [
      `variant:${name}`,
      // The extra class outranks Astryx's own rule, which comes later.
      {':is(.astryx-card)': {'--color-text-secondary': 'color-mix(in oklab, var(--color-text-primary) 82%, transparent)'}},
    ]),
  ),
};

/** Resting height to hover height to pressed flat, for whole-card targets. */
const liftable: Style = {
  ...sheet,
  transitionProperty: 'transform, box-shadow, background-color, border-color',
  transitionDuration: 'var(--duration-fast)',
  ':hover': {transform: 'translateY(-2px)', boxShadow: sheetShadow('med')},
  [`:active${ENABLED}`]: {
    transform: 'translateY(1px)',
    boxShadow: 'inset 0 1px 0 var(--skeu-glint), 0 1px 1px var(--skeu-cast)',
  },
};

/**
 * What opens above the page is a sheet too, of thicker stock than a card. It is
 * CSS alone, so it has its whole look in the frame it opens.
 */
const layer = (level: 'med' | 'high'): Style => ({
  ...sheetFace,
  ...surface,
  borderColor: 'transparent',
  boxShadow: [
    'inset 0 1px 0 var(--skeu-glint)',
    '0 var(--skeu-layer-depth) 0 var(--skeu-sheet-side)',
    `var(--shadow-${level})`,
  ].join(', '),
});

/** A row of a menu or list: the chosen one is a shallow recess in the sheet. */
const ROW_WELL = 'inset 0 1px 2px var(--skeu-well-shade), inset 0 0 0 1px var(--skeu-well-rim), 0 1px 0 var(--skeu-glint)';
const option: ComponentStyleMap[string] = {selected: {boxShadow: ROW_WELL}};

const all = (names: string[], base: Style): ComponentStyleMap =>
  Object.fromEntries(names.map(name => [name, {base}]));

const MENU_RADIUS = 'calc(var(--radius-element) + var(--spacing-1))';

export const physicalComponents: ComponentStyleMap = {
  // ---- Ground ---------------------------------------------------------------
  'app-shell': {
    base: {
      backgroundColor: 'var(--color-background-body)',
      backgroundImage: 'var(--skeu-ground-texture)',
      backgroundSize: 'var(--skeu-ground-size)',
      backgroundBlendMode: 'hard-light',
    },
  },

  // ---- Sheets ---------------------------------------------------------------
  card: {base: sheet, ...cardVariants},
  'clickable-card': {base: liftable, 'variant:transparent': flat},
  'selectable-card': {
    base: liftable,
    'variant:transparent': flat,
    // Selected cards are pushed in and stay in.
    'selected:true': {
      boxShadow:
        'inset 0 2px 5px var(--skeu-well-shade), 0 0 0 2px var(--color-accent), 0 1px 0 2px var(--skeu-glint)',
      transform: 'translateY(1px)',
    },
  },
  ...all(['top-nav', 'side-nav'], {...sheetFace, ...surface}),
  ...all(['popover', 'hover-card', 'drawer', 'bottom-sheet', 'mobile-nav-drawer', 'toast'], layer('med')),
  dialog: {base: layer('high')},
  // A menu hugs its rows, so its corners are theirs plus the gap between.
  ...all(
    ['selector-popup', 'multi-selector-popup', 'complex-selector-popup', 'typeahead-popup', 'context-menu'],
    {...layer('med'), borderRadius: MENU_RADIUS},
  ),
  'dropdown-menu': {base: layer('med'), 'presentation:popover': {borderRadius: MENU_RADIUS}},
  'selector-option-row': option,
  'multi-selector-option': option,
  'dropdown-menu-item': {
    base: {':active:where(:not(:disabled,[aria-disabled="true"]))': {boxShadow: ROW_WELL}},
  },
  // The target is a square wrapper; the painted, rounded box is inside it.
  'chat-composer': {base: {borderRadius: 'var(--radius-chat)', boxShadow: sheet.boxShadow}},
  // Opaque, so its text sits on the sheet's colour and not on the page's.
  'chat-message-bubble': {
    'variant:filled': {...sheetFace, ...surface, backgroundColor: 'var(--color-background-card)', boxShadow: sheetShadow('low')},
  },
  'avatar-group-overflow': {base: {color: 'var(--color-text-primary)'}},
  // Status fills are translucent, so they are laid over the sheet as an ink.
  banner: {
    base: {
      ...sheetFace,
      backgroundColor: 'var(--color-background-card)',
      boxShadow: sheetShadow('low'),
    },
    ...Object.fromEntries(
      ['info', 'success', 'warning', 'error'].map(status => [
        `status:${status}`,
        {
          backgroundColor: 'var(--color-background-card)',
          backgroundImage: `linear-gradient(var(--color-${status}-muted), var(--color-${status}-muted)), var(--skeu-sheet-texture)`,
        },
      ]),
    ),
  },
  tooltip: {
    base: {
      ...layer('med'),
    },
  },

  // ---- Keys -----------------------------------------------------------------
  button: {
    base: {'--skeu-face': 'var(--skeu-key)', ...key},
    'variant:primary': {'--skeu-face': 'var(--color-accent)'},
    'variant:destructive': {'--skeu-face': 'var(--color-error)'},
    'variant:ghost': softKey,
    // The key already shows its height, so elevation only lengthens the cast.
    'elevation:med': {filter: 'drop-shadow(0 4px 6px var(--skeu-cast))'},
    'elevation:high': {filter: 'drop-shadow(0 8px 12px var(--skeu-cast))'},
  },
  'toggle-button': {
    base: asOwnButton({'--skeu-face': 'var(--skeu-key)', ...key}),
    // Latched: it stays down until pressed again.
    'isPressed:true': asOwnButton({
      ...pressedKey,
      color: 'var(--color-text-accent)',
      ':hover': pressedKey,
    }),
  },
  'number-input-stepper': {base: {'--skeu-face': 'var(--skeu-key)', ...faceUp}},
  'kbd-key': {
    base: {
      '--skeu-face': 'var(--skeu-key)',
      ...faceUp,
      color: 'var(--color-text-primary)',
      boxShadow: keyShadow('2px', false),
      marginBlockEnd: '2px',
    },
  },
  'calendar-day': {
    selected: {
      '--skeu-face': 'var(--color-accent)',
      ...faceUp,
      boxShadow: keyShadow('1px', false),
    },
  },
  'calendar-range': rangeBand,
  'calendar-range-preview': rangeBand,
  'pagination-item': {
    selected: {
      '--skeu-face': 'var(--skeu-key)',
      ...faceUp,
      boxShadow: keyShadow('1px', false),
    },
  },

  // ---- Wells ----------------------------------------------------------------
  ...all(
    [
      'text-input', 'text-area', 'number-input', 'date-input',
      'date-range-input', 'time-input', 'date-time-input-date-segment',
      'date-time-input-time-segment',
    ],
    field,
  ),
  // A token lies 4px in from its field's edge, so its corners turn 4px tighter.
  tokenizer: {base: {...field, ':is(*) .astryx-token': tokenInField}},
  // Core puts this one 6px in, though only 4px from the top.
  typeahead: {base: {...field, ':is(*) .astryx-token': {...tokenInField, marginInlineStart: '-2px'}}},
  selector: {'variant:input': field},
  'multi-selector': {'variant:input': field},
  'complex-selector': {'variant:input': field},
  'file-input': {base: field},
  'code-block': {base: well},
  // Core paints this strip, which would hide the hollow's edge.
  'code-block-header': {base: {backgroundColor: 'transparent'}},
  skeleton: {base: {boxShadow: WELL_SHADOW}},

  // ---- Sliders and switches: a knob riding in a groove -----------------------
  'slider-track': {
    base: {...well, ...contrastEdge},
    'orientation:horizontal': {height: 'var(--skeu-groove)'},
    'orientation:vertical': {width: 'var(--skeu-groove)'},
  },
  'slider-thumb': {
    base: {
      '--skeu-face': 'var(--skeu-knob)',
      ...knob,
      // The size is fixed in Slider because the travel is worked out from it;
      // scale enlarges the knob without moving where it stops.
      scale: 'var(--skeu-knob-scale)',
      ...contrastEdge,
      ':focus-visible': {
        outline: '2px solid var(--color-accent)',
        outlineOffset: '3px',
      },
    },
  },
  switch: {
    base: {...well, transitionProperty: 'background-color, box-shadow'},
    checked: {
      backgroundColor: 'var(--color-accent)',
      boxShadow: WELL_SHADOW,
    },
  },
  'switch-thumb': {
    base: {'--skeu-face': 'var(--skeu-knob)', ...knob},
    // A real knob is one size at both ends of its travel.
    'size:sm': {width: '16px', height: '16px'},
    'size:md': {width: '20px', height: '20px'},
  },
  'segmented-control': {base: {...well, padding: '3px'}},
  'segmented-control-item': {
    selected: {
      '--skeu-face': 'var(--skeu-key)',
      ...faceUp,
      boxShadow: keyShadow('1px', false),
    },
  },
  'progress-bar-track': {base: {...well, height: 'var(--skeu-groove)'}},
  'progress-bar-fill': {
    base: {
      backgroundImage:
        'linear-gradient(rgb(255 255 255 / 0.45), rgb(255 255 255 / 0.08) 45%, rgb(0 0 0 / 0.18))',
      boxShadow: 'inset 0 0 0 1px rgb(0 0 0 / 0.2)',
    },
  },
  'checkbox-indicator': {
    base: {...well, transitionProperty: 'background-color, box-shadow'},
    checked: {
      backgroundColor: 'var(--color-accent)',
      backgroundImage: 'var(--skeu-key-sheen)',
      boxShadow: WELL_SHADOW,
    },
  },
  'radio-indicator': {
    base: well,
    checked: {backgroundColor: 'var(--color-accent)', boxShadow: WELL_SHADOW},
  },
  'radio-indicator-dot': {
    base: {boxShadow: '0 1px 2px rgb(0 0 0 / 0.5), inset 0 -1px 1px rgb(0 0 0 / 0.2)'},
  },

  // ---- Small parts ----------------------------------------------------------
  // A folder tab needs an edge to rise from, so the strip always has its rule,
  // with or without `hasDivider`. It is painted behind the tabs: the selected
  // one covers its stretch and opens onto the page below.
  'tab-list': {
    base: {
      paddingBlockEnd: '0',
      borderBlockEndStyle: 'none',
      backgroundImage: 'linear-gradient(var(--skeu-edge), var(--skeu-edge))',
      backgroundPosition: '0 100%',
      backgroundSize: '100% 1px',
      backgroundRepeat: 'no-repeat',
    },
  },
  // The accent line sits on the rule the tab now touches.
  'tab-indicator': {base: {bottom: '0'}},
  tab: {
    // Made of whatever it stands on, so it reads as one piece with it.
    selected: {
      backgroundColor: 'var(--skeu-surface)',
      backgroundImage: 'var(--skeu-surface-texture)',
      backgroundBlendMode: 'hard-light',
      borderRadius: 'var(--radius-element) var(--radius-element) 0 0',
      boxShadow:
        // Inset, because the strip clips anything outside its first tab.
        'inset 1px 0 0 var(--skeu-edge), inset -1px 0 0 var(--skeu-edge), inset 0 1px 0 var(--skeu-edge), inset 0 2px 0 var(--skeu-glint)',
    },
  },
  badge: {
    base: {
      backgroundImage: 'var(--skeu-key-sheen)',
      boxShadow: 'inset 0 1px 0 var(--skeu-glint), 0 0 0 1px var(--skeu-edge), 0 1px 1px var(--skeu-cast)',
    },
  },
  token: {
    base: {
      backgroundImage: 'var(--skeu-key-sheen)',
      boxShadow: 'inset 0 1px 0 var(--skeu-glint), 0 0 0 1px var(--skeu-edge), 0 1px 2px var(--skeu-cast)',
    },
  },
  'status-dot': {
    base: {
      backgroundImage: 'radial-gradient(circle at 35% 28%, rgb(255 255 255 / 0.75), transparent 45%)',
      boxShadow: 'inset 0 -1px 1px rgb(0 0 0 / 0.2), 0 0 0 1px rgb(0 0 0 / 0.25), 0 1px 0 1px var(--skeu-glint)',
    },
  },
  divider: {
    // The box shadow would square off a labelled divider, so only the plain
    // rule takes the lit lower lip.
    'orientation:horizontal': {
      backgroundImage: 'linear-gradient(var(--skeu-score), var(--skeu-score))',
      boxShadow: '0 1px 0 var(--skeu-glint)',
    },
    'orientation:vertical': {
      backgroundImage: 'linear-gradient(var(--skeu-score), var(--skeu-score))',
      boxShadow: '1px 0 0 var(--skeu-glint)',
    },
  },
};

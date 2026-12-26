import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {cardstockTheme} from 'astryx-skeuomorphic/themes/cardstock';

// `extends` replaces a nested state block whole when the key matches, so these
// spell the same state differently and add to the base's block instead.
// Core marks a finger's press itself, as `:active` can come late or not at all.
const PRESS = ':is(:active,[data-astryx-press="on"]):where(:not(:disabled,[aria-disabled="true"]))';
const OWN = ':is(.astryx-button):where(:not(:disabled,[aria-disabled="true"]))';

/**
 * The look with no WebGL, and for dialogs and menus: a thin white lip, glaze
 * lying a little deeper just inside it, and a close, small shadow.
 */
const LIP = 'inset 0 0 0 1px light-dark(#ffffffb3, #ffe6c41f)';
const POOL = 'inset 0 0 5px 1px light-dark(#7fa3a326, #ffdcae0f)';
const tile = (isDown: boolean) =>
  [
    LIP,
    POOL,
    `inset 0 ${isDown ? '1px 2px' : '0px 0px'} light-dark(#2d44551f, #00000033)`,
    '0 0 0 0.5px light-dark(#2d445526, #00000066)',
    `0 ${isDown ? '0.5px 1px' : '2px 4px'} var(--skeu-cast)`,
  ].join(', ');
const down = {boxShadow: tile(true), backgroundImage: 'none', transform: 'translateY(var(--skeu-travel))'};
/** A hollow: shaded under its near edge, with light along the far one. */
const HOLLOW = 'inset 0 1.5px 3px var(--skeu-well-shade), inset 0 0 0 0.5px var(--skeu-well-rim), 0 1px 0 var(--skeu-light)';

/**
 * A slab lying over the page: light on its lip, glaze gathered inside that, a
 * side you can see, and a shadow as deep as the slab is high.
 */
const slab = (rim: number, height: number) =>
  [
    'inset 0 1px 0.5px light-dark(#ffffff, #ffffff2b)',
    'inset 0 -1.5px 1.5px light-dark(#5f7f8433, #0000004d)',
    // A wide rim has grains under it, so its glaze stays clear by day.
    `inset 0 0 0 ${rim}px ${rim > 4 ? 'light-dark(#ffffff40, #34363b80)' : 'light-dark(#ffffff8c, #ffffff0a)'}`,
    `inset 0 0 ${rim > 4 ? 7 : 5}px ${rim}px light-dark(#7fa3a340, #00000033)`,
    '0 0 0 0.5px light-dark(#2d44551f, #00000080)',
    '0 2px 0 -0.5px light-dark(#cbd7d5, #3e4046)',
    `0 ${height / 2 + 1}px ${height}px light-dark(#22333c38, #00000080)`,
    `0 ${height * 1.5}px ${height * 3}px light-dark(#22333c26, #00000066)`,
  ].join(', ');
const layer = {backgroundImage: 'none', boxShadow: slab(2.5, 6)};
/** Core lays an opaque box over all of these two, lip and all. */
const panel = {backgroundImage: 'none', boxShadow: slab(4, 14), ':is(*) > div': {backgroundColor: 'transparent'}};
const MENU_RADIUS = 'calc(var(--radius-element) + var(--spacing-1))';

/** A row gives under the pointer, like a thumb mark in the slab. */
const dent = (depth: number) => ({
  backgroundColor: 'light-dark(#dee7e5, #26282c)',
  backgroundImage: 'none',
  boxShadow: `inset 0 ${depth}px ${depth * 2}px var(--skeu-well-shade), inset 0 -1px 0 var(--skeu-light)`,
});
const ROW = ':is([data-astryx-pressable],[data-size]):where(:not([aria-disabled="true"]))';
const row = {[`${ROW}:is(:hover,[data-highlighted])`]: dent(1), [`${ROW}:active`]: dent(2)};
/**
 * What is chosen is lit from behind, like the grains: a thin place in the wall,
 * brightest in the middle, its glaze deeper towards the edge. By day that is
 * washed cobalt, after dark lamplit white. The scene draws the same where it can.
 */
const INK = 'light-dark(#233a58, #1f2a38)';
const lit = {
  backgroundColor: 'light-dark(#4b6388, #b9beb7)',
  backgroundImage: 'radial-gradient(75% 80% at 50% 52%, light-dark(#5c759c, #f1efe1) 15%, transparent)',
  boxShadow: 'inset 0 0 5px light-dark(#35496c99, #6f777580), 0 0 8px light-dark(#ffffff00, #f1efe130)',
};
/** A paler wash, for keys with a label on them. */
const washed = {
  backgroundColor: 'light-dark(#b6c8da, #a3a79f)',
  backgroundImage: 'radial-gradient(75% 85% at 50% 52%, light-dark(#e8f0f5, #d3d1c4) 10%, transparent)',
  boxShadow: 'inset 0 0 6px light-dark(#8ba4bf80, #6f777580), 0 0 6px light-dark(#ffffff00, #f1efe11f)',
  color: INK,
};
/** A whole row is a thicker wall than a small mark, so its light is lower. */
const glow = (edge: string, middle: string) => ({
  backgroundColor: edge,
  backgroundImage: `radial-gradient(70% 130% at 50% 50%, ${middle}, transparent)`,
  boxShadow: 'inset 0 0 7px light-dark(#8ba4bf59, #00000033)',
});
const chosen = {
  ...glow('light-dark(#ccdae6, #3e4343)', 'light-dark(#e9f1f6, #565a58)'),
  [`${ROW}:is(:hover,[data-highlighted])`]: glow('light-dark(#b9ccdc, #474c4b)', 'light-dark(#dae6ef, #616562)'),
};

/** The clear grains of the plates, set still in a dialog's rim. */
const sprigs = (isFoot: boolean) => {
  const leaf = (length: number, width: number, color: string) =>
    `<path d='M0-${length}Q${width * 2} 0 0 ${length}Q-${width * 2} 0 0-${length}Z' fill='${color}'/><path d='M0-${length * 0.5}Q${width} 0 0 ${length * 0.5}Q-${width} 0 0-${length * 0.5}Z' fill='#fff' opacity='.85'/>`;
  const art = Array<string>(5).fill('#9fb8b1')
    .map((color, i) =>
      `<g transform='translate(${23 + i * 46} 8)scale(1 ${isFoot ? -1 : 1})' opacity='${[0.45, 0.75, 0.9, 0.75, 0.45][i]}'>${leaf(5, 2, color)}<g transform='translate(-6.4 .9)rotate(-30)'>${leaf(4, 1.75, color)}</g><g transform='translate(6.4 .9)rotate(30)'>${leaf(4, 1.75, color)}</g></g>`)
    .join('');
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='230' height='16'>${art}</svg>`).replace(/'/g, '%27')}")`;
};

/** One repeat of a key fret, huiwen, standing on its line. */
const FRET = `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='8' height='7' preserveAspectRatio='none' viewBox='0 0 8 7'><path d='M0 6.5H8M.5 6.5V.5H6.5V4.5H2.5V2.5H4.5' fill='none' stroke='#000' stroke-linejoin='round'/></svg>").replace(/'/g, '%27')}")`;

/** An empty mark: a small hollow, waiting for its light. */
const unlit = {
  borderWidth: '0',
  backgroundImage: 'none',
  backgroundColor: 'light-dark(#dee7e5, #212327)',
  boxShadow:
    'inset 0 2px 3px light-dark(#2d445540, #00000059), inset 0 -3px 3px -1px light-dark(#ffffff99, #ffffff24), 0 1px 0 light-dark(#ffffffd9, #ffffff3d)',
};
const marked = {...lit, borderWidth: '0'};
const mark = {base: unlit, checked: marked};

const dish = {
  backgroundImage: 'none',
  backgroundColor: 'light-dark(#f6f8f7, #37383d)',
  color: 'var(--color-text-accent)',
  boxShadow:
    'inset 0 0 0 0.5px light-dark(#2d445533, #00000066), inset 0 0 0 2px light-dark(#ffffff, #4a4744), inset 0 0 0 3px light-dark(#8a9db9, #d8d6c859)',
};

/** A cup set on its saucer: down at once, back without a bounce. */
const setting = {
  // Not colour: labels must change with the light, or they vanish for a moment.
  transitionProperty: 'transform, box-shadow, background-color, opacity',
  transitionDuration: '150ms',
  transitionTimingFunction: 'cubic-bezier(0.2, 0.7, 0.3, 1)',
};
const quick = {transitionDuration: '55ms'};

/** Glazes with a little colour in them, over the same white body. */
const GLAZES: Record<string, [light: string, dark: string]> = {
  yellow: ['#f3ecd3', '#3d382a'],
  orange: ['#f5e5d5', '#40342b'],
  red: ['#f4dfda', '#40302e'],
  pink: ['#f4e3e1', '#3f3233'],
  purple: ['#e6e3ef', '#34323e'],
  blue: ['#dee6ee', '#2d343f'],
  cyan: ['#dbe9ed', '#2b383e'],
  teal: ['#d8e9e4', '#2b3a37'],
  green: ['#dfebdc', '#313a2f'],
  gray: ['#e5e9e8', '#36373b'],
};
const INKS: Record<string, [light: string, dark: string]> = {
  yellow: ['#5a4710', '#ecdcae'],
  orange: ['#6d3c1a', '#f0cfb0'],
  red: ['#7a2f2b', '#f2c4bc'],
  pink: ['#74383d', '#f0c8c8'],
  purple: ['#483f70', '#d8d1ee'],
  blue: ['#3b5273', '#c0ccdd'],
  cyan: ['#1f4f61', '#b9d9e3'],
  teal: ['#1d5148', '#b8dccf'],
  green: ['#34522a', '#cbdfb9'],
};
const colors = (group: Record<string, [string, string]>, name: string) =>
  Object.fromEntries(Object.entries(group).map(([hue, pair]) => [`--color-${name}-${hue}`, pair]));

/** Thin white porcelain from the kiln, cobalt under the glaze, light behind. */
export const potteryTheme = defineTheme({
  name: 'pottery',
  extends: cardstockTheme,

  palette: themePalette({
    accent: '#4b6388',
    neutral: '#70777c',
    recipe: 'astryx-oklch-v2',
  }),

  typography: {
    scale: {base: 16, ratio: 1.22},
    body: {family: 'Alegreya Sans', fallbacks: 'Optima, Candara, system-ui, sans-serif'},
    heading: {family: 'Marcellus', fallbacks: 'Optima, "Iowan Old Style", Georgia, serif', weight: 'normal'},
  },
  motion: {fast: 110, medium: 240, slow: 600, ratio: 0.75},

  localTokens: {
    '--skeu-side-shade': '14%',
    '--skeu-rim-shade': '8%',
    '--skeu-light': ['#ffffffd9', '#ffe6c417'],
    '--skeu-key-light': ['#ffffff', '#ffe6c433'],
    '--skeu-shade': ['#2d445514', '#00000033'],
    '--skeu-cast': ['#22333c33', '#00000066'],

    '--skeu-ground-texture': 'none',
    '--skeu-sheet-texture': 'none',
    '--skeu-sheet-sheen': 'none',
    '--skeu-sheet-depth': '0px',
    '--skeu-layer-depth': '0px',
    '--skeu-sheet-side': ['#ffffff00', '#ffffff00'],
    '--skeu-edge': ['#2d44551f', '#ffe6c41a'],
    '--skeu-score': ['#3a47521f', '#ffffff1a'],

    '--skeu-key': ['#fafcfb', '#3b3c41'],
    '--skeu-key-texture': 'none',
    '--skeu-key-sheen': 'none',
    '--skeu-key-sheen-down': 'none',
    '--skeu-travel': '2px',
    '--skeu-knob': ['#f0f4f2', '#b9b3aa'],
    '--skeu-knob-scale': '1.15',

    // A thinner wall: deeper glaze by day, more lamplight after dark.
    '--skeu-well': ['#dee7e5', '#33353a'],
    '--skeu-well-shade': ['#2d44552e', '#00000066'],
    '--skeu-well-rim': ['#2d44551f', '#00000040'],
    '--skeu-groove': '15px',
  },

  tokens: {
    '--size-element-md': '36px',

    '--color-background-body': ['#e9eeed', '#17191c'],
    '--color-background-surface': ['#f6f8f7', '#282a2e'],
    '--color-background-card': ['#f6f8f7', '#282a2e'],
    '--color-background-popover': ['#f6f8f7', '#303136'],
    '--color-background-muted': ['#dee7e5', '#33353a'],
    '--color-background-inverted': ['#f6f8f7', '#37383d'],
    '--color-text-primary': ['#1f2933', '#f3efe8'],
    '--color-text-secondary': ['#48525b', '#c5c0b8'],
    '--color-text-disabled': ['#8b9196', '#77767a'],
    '--color-icon-disabled': ['#8b9196', '#77767a'],
    '--color-icon-secondary': ['#5a656e', '#aba69e'],
    // Washed cobalt by day. After dark there is no blue: it is all lamplight.
    '--color-accent': ['#4b6388', '#d8d6c8'],
    '--color-on-accent': ['#ffffff', '#1f2a38'],
    '--color-accent-muted': ['#dde4eb', '#3f4140'],
    '--color-text-accent': ['#3b5273', '#e6e3d6'],
    '--color-icon-accent': ['#4b6388', '#e6e3d6'],
    '--focus-outline-color': ['#5d779e', '#d8d6c8'],
    // Copper red, the other colour that survives under a glaze.
    '--color-error': ['#8e4b45', '#94544e'],
    '--color-on-error': ['#ffffff', '#ffffff'],
    '--color-overlay': ['#22333c73', '#08090bb3'],
    '--color-border': ['#2d44551f', '#ffffff1a'],
    '--color-border-emphasized': ['#a9b2b4', '#5b5b60'],
    '--color-border-control': ['#a3adb0', '#6a6863'],
    '--color-skeleton': ['#dfe6e4', '#3a3a3e'],
    '--color-warning-muted': ['#f3e9c9', '#453d29'],
    '--color-on-warning-muted': ['#5a4710', '#ecdcae'],
    ...colors(GLAZES, 'background'),
    ...colors(INKS, 'text'),

    '--radius-inner': '7px',
    '--radius-element': '10px',
    '--radius-container': '24px',

    '--shadow-low':
      'inset 0 0 0 1px light-dark(#ffffff99, #ffe6c41a), 0 1px 1.5px light-dark(#22333c38, #00000080), 0 3px 6px light-dark(#22333c1f, #0000004d)',
    '--shadow-med':
      'inset 0 0 0 1px light-dark(#ffffff99, #ffe6c41f), 0 1px 2px light-dark(#22333c33, #00000080), 0 6px 14px light-dark(#22333c2b, #00000066)',
    '--shadow-high':
      'inset 0 0 0 1px light-dark(#ffffff99, #ffe6c424), 0 2px 4px light-dark(#22333c33, #00000080), 0 14px 32px light-dark(#22333c33, #00000080)',
  },

  components: {
    'app-shell': {base: {fontVariantNumeric: 'lining-nums'}},
    // Room for a plate's rim round what lies on it.
    card: {base: {'--astryx-card-padding': '28px'}},
    dialog: {
      base: {
        '--astryx-dialog-padding': '28px',
        borderColor: 'transparent',
        backgroundImage: `${sprigs(false)}, ${sprigs(true)}`,
        backgroundPosition: '50% 0, 50% 100%',
        backgroundRepeat: 'no-repeat',
        backgroundBlendMode: 'normal',
        boxShadow: slab(15, 14),
      },
    },
    // The painted box of a dropdown menu is the popover round it.
    popover: {base: {...layer, ':has(> .astryx-dropdown-menu)': {borderRadius: MENU_RADIUS}}},
    'hover-card': {base: layer},
    'context-menu': {base: layer},
    'selector-popup': {base: layer},
    'multi-selector-popup': {base: layer},
    'complex-selector-popup': {base: layer},
    'typeahead-popup': {base: layer},
    'dropdown-menu': {base: {backgroundImage: 'none', boxShadow: 'none'}},
    'mobile-nav-drawer': {base: layer},
    drawer: {base: panel},
    'bottom-sheet': {base: panel},
    'dropdown-menu-item': {base: row},
    'selector-option-row': {base: row, selected: chosen},
    'multi-selector-option': {base: row, selected: chosen},
    'typeahead-item': {base: row},
    icon: {'color:accent': {color: 'var(--color-icon-accent)'}},
    button: {
      base: {boxShadow: tile(false), fontWeight: 'var(--font-weight-medium)', ...setting, [PRESS]: {...down, ...quick}},
      'variant:primary': {backgroundImage: 'radial-gradient(70% 90% at 50% 52%, light-dark(#5a739a, #f1efe1), transparent)'},
    },
    'toggle-button': {
      base: {[OWN]: {boxShadow: tile(false), ...setting}, [OWN + PRESS]: {...down, ...quick}},
      'isPressed:true': {[OWN]: {...down, ...washed}, [`${OWN}:hover`]: {...down, ...washed}},
    },
    'pagination-item': {selected: washed},
    'segmented-control': {base: {borderRadius: '13px'}},
    'segmented-control-item': {base: {borderRadius: '10px'}, selected: washed},

    // What you say is washed with cobalt, or lit; what you hear is plain.
    'chat-message-bubble': {
      'variant:filled': {backgroundColor: 'var(--color-background-card)', borderRadius: '16px', boxShadow: 'var(--shadow-low)'},
      'variant:filled+sender:user': {
        backgroundColor: 'light-dark(#dee6ee, #4a4e4c)',
        color: 'var(--color-text-primary)',
      },
    },
    'chat-composer': {
      base: {
        boxShadow: 'none',
        ':is(*) > [data-astryx-field-frame]': {backgroundColor: 'var(--skeu-well)', boxShadow: HOLLOW},
      },
    },

    // The fret on the rim of a bowl, painted under the open tab. The scene also
    // presses it faintly into the rest of the line; here that is a plain rule.
    'tab-list': {base: {backgroundImage: 'linear-gradient(var(--skeu-score), var(--skeu-score))'}},
    tab: {base: {transitionProperty: 'background-color'}, selected: {backgroundColor: 'transparent', backgroundImage: 'none', boxShadow: 'none'}},
    'tab-indicator': {
      base: {
        height: '7px',
        borderRadius: '0',
        backgroundColor: 'var(--color-accent)',
        maskImage: FRET,
        maskSize: '8px 7px',
        // Whole repeats only, a hair wider or narrower to fit.
        maskRepeat: 'round no-repeat',
        // Forced to the page's own colour it would vanish.
        forcedColorAdjust: 'none',
      },
    },
    divider: {
      'orientation:horizontal': {boxShadow: 'none'},
      'orientation:vertical': {boxShadow: 'none'},
    },

    'checkbox-indicator': {...mark, 'checked:indeterminate': marked},
    'radio-indicator': mark,
    'radio-indicator-dot': {base: {boxShadow: 'none'}},
    switch: {checked: lit},

    'step-bar': {
      base: {
        backgroundColor: 'var(--skeu-well)',
        boxShadow: HOLLOW,
        ':is([data-orientation="horizontal"] *)': {height: '15px', borderRadius: '999px', marginBlockEnd: '4px'},
      },
    },
    'step-indicator': {base: {boxShadow: 'inset 0 0 0 1px var(--color-border)', borderRadius: '50%'}},
    'progress-bar-fill': {base: {backgroundImage: 'linear-gradient(#ffffff00, #ffffff4d 40% 60%, #ffffff00)', boxShadow: 'inset 0 0 3px #00000040'}},

    // Little dishes: a white lip, then a fine painted ring.
    avatar: {base: {borderRadius: '50%'}},
    'avatar-fallback': {base: {borderRadius: 'inherit', ...dish}},
    // The extra class outranks Core's own colour for it.
    'avatar-group-overflow': {base: {':is(.astryx-avatar-group-overflow)': dish}},
    // The hollow has an edge of its own, so the dashes move in.
    'file-input': {
      'mode:dropzone': {
        position: 'relative',
        borderColor: 'transparent',
        borderRadius: '16px',
        '::after': {
          content: '""',
          position: 'absolute',
          inset: '7px',
          border: '1px dashed var(--color-border-control)',
          borderRadius: '9px',
          pointerEvents: 'none',
        },
      },
    },
    badge: {base: {backgroundImage: 'none', borderColor: 'transparent', boxShadow: 'none'}},
    token: {base: {backgroundImage: 'none', borderColor: 'transparent', boxShadow: 'none'}},
    'status-dot': {base: {backgroundImage: 'none', boxShadow: 'none'}},
    'kbd-key': {base: {boxShadow: tile(false)}},

    'calendar-range': {base: {
        // It runs on from cell to cell, so it is shaded only above and below.
        backgroundColor: 'transparent',
        backgroundImage: 'linear-gradient(light-dark(#c3d3e1, #3e4343), light-dark(#e6eef5, #565a58) 35% 65%, light-dark(#c3d3e1, #3e4343))',
        boxShadow: 'none',
      }},
    'calendar-day': {selected: lit},
    toast: {base: {...layer, color: 'var(--color-text-primary)'}},
    tooltip: {base: {backgroundImage: 'none', boxShadow: slab(1.5, 4), color: 'var(--color-text-primary)'}},
  },
});

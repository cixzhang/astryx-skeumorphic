import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {defineSyntaxTheme} from '@astryxdesign/core/theme/syntax';
import {cardstockTheme} from 'astryx-skeuomorphic/themes/cardstock/base';
import {dataColors} from 'astryx-skeuomorphic/themes/cardstock/dataColors';
import {potteryIndicators} from './indicators.js';
import {marks, steps} from './marks.js';

// `extends` replaces a nested state block whole when the key matches, so these
// spell the same state differently and add to the base's block instead.
// Core marks a finger's press itself, as `:active` can come late or not at all.
const PRESS = ':is(:active,[data-astryx-press="on"]):where(:not(:disabled,[aria-disabled="true"]))';
const OWN = ':is(.astryx-button):where(:not(:disabled,[aria-disabled="true"]))';

/**
 * The look with no WebGL, and for tooltips: a thin white lip, glaze
 * lying a little deeper just inside it, and a close, small shadow.
 */
const LIP = 'inset 0 0 0 1px light-dark(#ffffffb3, #ffe6c41f)';
const POOL = 'inset 0 0 5px 1px light-dark(#8a9a9e26, #ffdcae0f)';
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
const HOLLOW = 'inset 0 1.5px 3px var(--skeu-well-shade), inset 0 0 0 0.5px var(--skeu-well-rim), 0 1px 0 var(--skeu-glint)';

/**
 * A slab lying over the page: light on its lip, glaze gathered inside that, a
 * side you can see, and a shadow as deep as the slab is high.
 */
const slab = (rim: number, height: number) =>
  [
    'inset 0 1px 0.5px light-dark(#ffffff, #ffffff2b)',
    'inset 0 -1.5px 1.5px light-dark(#6b7a7f33, #0000004d)',
    // A wide rim has grains under it, so its glaze stays clear by day.
    `inset 0 0 0 ${rim}px ${rim > 4 ? 'light-dark(#ffffff40, #36363880)' : 'light-dark(#ffffff8c, #ffffff0a)'}`,
    `inset 0 0 ${rim > 4 ? 7 : 5}px ${rim}px light-dark(#8a9a9e38, #00000033)`,
    '0 0 0 0.5px light-dark(#2d44551f, #00000080)',
    '0 2px 0 -0.5px light-dark(#d6d9d9, #404042)',
    `0 ${height / 2 + 1}px ${height}px light-dark(#22333c38, #00000080)`,
    `0 ${height * 1.5}px ${height * 3}px light-dark(#22333c26, #00000066)`,
  ].join(', ');
const layer = {backgroundImage: 'none', boxShadow: slab(2.5, 6)};
/** Core lays an opaque box over all of these two, lip and all. */
const panel = {backgroundImage: 'none', boxShadow: slab(4, 14), ':is(*) > div': {backgroundColor: 'transparent'}};
const MENU_RADIUS = 'calc(var(--radius-element) + var(--spacing-1))';

/** A row gives under the pointer, like a thumb mark in the slab. */
const dent = (depth: number) => ({
  backgroundColor: 'light-dark(#e8eaea, #262628)',
  backgroundImage: 'none',
  boxShadow: `inset 0 ${depth}px ${depth * 2}px var(--skeu-well-shade), inset 0 -1px 0 var(--skeu-glint)`,
});
const ROW = ':is([data-astryx-pressable],[data-size]):where(:not([aria-disabled="true"]))';
const row = {[`${ROW}:is(:hover,[data-highlighted])`]: dent(1), [`${ROW}:active`]: dent(2)};
/**
 * What is chosen is lit from behind, like the grains: a thin place in the wall,
 * brightest in the middle, its glaze deeper towards the edge. The scene draws
 * the same where it can. Small marks with a white tick are washed cobalt by day.
 */
const INK = 'light-dark(#1f2a3c, #1f2a38)';
const lit = {
  backgroundColor: 'light-dark(#4b6388, #b9beb7)',
  backgroundImage: 'radial-gradient(75% 80% at 50% 52%, light-dark(#5c759c, #f1efe1) 15%, transparent)',
  boxShadow: 'inset 0 0 5px light-dark(#35496c99, #6f777580), 0 0 8px light-dark(#ffffff00, #f1efe130)',
};
/** Clear glaze over white, for places with a label: milk, then thin cobalt at the edge. */
const washed = {
  backgroundColor: 'light-dark(#c3d0e2, #a3a79f)',
  backgroundImage: 'radial-gradient(75% 85% at 50% 52%, light-dark(#fafcff, #d3d1c4) 25%, transparent)',
  boxShadow: 'inset 0 0 5px light-dark(#7f95b8, #6f777580), 0 0 6px light-dark(#ffffff00, #f1efe11f)',
  color: INK,
};
/** A small round one, whose glaze is deep enough to stand out from a lit range. */
const pearl = {
  ...washed,
  backgroundColor: 'light-dark(#aebdd6, #b9beb7)',
  backgroundImage: 'radial-gradient(75% 80% at 50% 52%, light-dark(#ffffff, #f1efe1) 38%, transparent)',
  boxShadow: 'inset 0 0 4px 1.5px light-dark(#6c84ab, #6f777580), 0 0 8px light-dark(#ffffff00, #f1efe130)',
  '--color-on-accent': INK,
};
/** A whole row is a thicker wall than a small mark, so its light is lower. */
const glow = (edge: string, middle: string) => ({
  backgroundColor: edge,
  backgroundImage: `radial-gradient(70% 130% at 50% 50%, ${middle}, transparent)`,
  boxShadow: 'inset 0 0 7px light-dark(#7f95b899, #00000033)',
});
const chosen = {
  ...glow('light-dark(#d2dcea, #414241)', 'light-dark(#f8fbff, #585955)'),
  [`${ROW}:is(:hover,[data-highlighted])`]: glow('light-dark(#c2cfe2, #4a4b49)', 'light-dark(#eef3fb, #636460)'),
};

/** With no picture on the row, the scene can draw the tick in it. */
const plainly = {
  backgroundColor: 'light-dark(#e5ebf4, #4b4c4a)',
  backgroundImage: 'none',
  boxShadow: 'inset 0 0 7px light-dark(#7f95b899, #00000033)',
  [`${ROW}:is(:hover,[data-highlighted])`]: {backgroundColor: 'light-dark(#d6e0ed, #575855)', backgroundImage: 'none'},
};

/** The clear grains of the plates, set still in a dialog's rim, with no WebGL. */
const sprigs = (isFoot: boolean) => {
  const leaf = (length: number, width: number, color: string) =>
    `<path d='M0-${length}Q${width * 2} 0 0 ${length}Q-${width * 2} 0 0-${length}Z' fill='${color}'/><path d='M0-${length * 0.5}Q${width} 0 0 ${length * 0.5}Q-${width} 0 0-${length * 0.5}Z' fill='#fff' opacity='.85'/>`;
  const art = Array<string>(5).fill('#a3b6d2')
    .map((color, i) =>
      `<g transform='translate(${23 + i * 46} 8)scale(1 ${isFoot ? -1 : 1})' opacity='${[0.45, 0.75, 0.9, 0.75, 0.45][i]}'>${leaf(5, 2, color)}<g transform='translate(-6.4 .9)rotate(-30)'>${leaf(4, 1.75, color)}</g><g transform='translate(6.4 .9)rotate(30)'>${leaf(4, 1.75, color)}</g></g>`)
    .join('');
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='230' height='16'>${art}</svg>`).replace(/'/g, '%27')}")`;
};

/** One repeat of a key fret, huiwen, standing on its line. */
const FRET = `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='8' height='7' preserveAspectRatio='none' viewBox='0 0 8 7'><path d='M0 6.5H8M.5 6.5V.5H6.5V4.5H2.5V2.5H4.5' fill='none' stroke='#fffefa' stroke-linejoin='round'/></svg>").replace(/'/g, '%27')}")`;

/** An empty mark: a small hollow, waiting for its light. */
const unlit = {
  borderWidth: '0',
  backgroundImage: 'none',
  backgroundColor: 'light-dark(#e6e8e8, #212123)',
  boxShadow:
    'inset 0 2px 3px light-dark(#2d445540, #00000059), inset 0 -3px 3px -1px light-dark(#ffffff99, #ffffff24), 0 1px 0 light-dark(#ffffffd9, #ffffff3d)',
};
const marked = {...lit, borderWidth: '0'};
const mark = {base: unlit, checked: marked};

/** So faint a glaze needs an edge to be seen by. */
const HAIR = 'inset 0 0 0 1px light-dark(#2d44551c, #ffffff14)';

const dish = {
  backgroundImage: 'none',
  backgroundColor: 'light-dark(#fafafa, #39393b)',
  color: 'var(--color-text-secondary)',
  boxShadow:
    'inset 0 0 0 0.5px light-dark(#2d445533, #00000066), inset 0 0 0 2px light-dark(#ffffff, #4a4744), inset 0 0 0 3px light-dark(#b9c0c8, #d8d6c859)',
};

/** Sixteen brushed petals between two lines, as an image that only says where the paint goes. */
const PETALS = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100" fill="none" stroke="#000"><circle r="46.5" stroke-width="1"/><circle r="34" stroke-width="1.6"/>${
    Array.from({length: 16}, (_, i) => `<path transform="rotate(${i * 22.5})" d="M-5.6-34.6C-5.6-40-2.4-42.4 0-44.6 2.4-42.4 5.6-40 5.6-34.6" stroke-width="1.1"/><path transform="rotate(${i * 22.5})" d="M0-36.4C-1.9-38.2-1.2-40 0-41.4 1.2-40 1.9-38.2 0-36.4Z" fill="#000" stroke="none"/>`).join('')
  }</svg>`,
)}")`;

/**
 * A small dish for initials, with petals brushed round its rim. By day they are
 * cobalt; in the dark, the same pale light as the cut-outs.
 */
const medallion = {
  ...dish,
  position: 'relative',
  backgroundImage: 'radial-gradient(70% 46% at 36% 20%, light-dark(#ffffff, #ffffff14), transparent)',
  boxShadow: 'inset 0 0 0 0.5px light-dark(#2d445540, #00000080), 0 1px 2px light-dark(#2d445533, #00000080)',
  '::after': {
    content: '""',
    position: 'absolute',
    inset: '0',
    pointerEvents: 'none',
    backgroundColor: 'light-dark(color-mix(in srgb, var(--color-accent) 80%, #ffffff), #d8d6c880)',
    maskImage: PETALS,
    maskSize: '100% 100%',
  },
};

/** A cup set on its saucer: down at once, back without a bounce. */
const setting = {
  // Not colour: labels must change with the light, or they vanish for a moment.
  transitionProperty: 'transform, box-shadow, background-color, opacity',
  transitionDuration: '150ms',
  transitionTimingFunction: 'cubic-bezier(0.2, 0.7, 0.3, 1)',
};
const quick = {transitionDuration: '55ms'};

/** Glazes with only a breath of colour in them, over the same white body. */
const GLAZES: Record<string, [light: string, dark: string]> = {
  yellow: ['#f6f2e5', '#36342e'],
  orange: ['#f6eee6', '#38322e'],
  red: ['#f6ece8', '#383030'],
  pink: ['#f6eeec', '#373032'],
  purple: ['#efeef3', '#323038'],
  blue: ['#ebeff2', '#2e3238'],
  cyan: ['#eaf0f2', '#2d3438'],
  teal: ['#e8f0ee', '#2d3434'],
  green: ['#ecf2ea', '#303430'],
  gray: ['#eef0f0', '#323336'],
};
const INKS: Record<string, [light: string, dark: string]> = {
  yellow: ['#514729', '#e5dcc3'],
  orange: ['#5c412e', '#e4d2c1'],
  red: ['#623937', '#e3cac5'],
  pink: ['#614043', '#e3cdcd'],
  purple: ['#48435e', '#d7d3e3'],
  blue: ['#445163', '#c5cbd5'],
  cyan: ['#2f4953', '#c4d5db'],
  teal: ['#2d4a45', '#c3d6cf'],
  green: ['#3b4c36', '#cfdac6'],
};
const colors = (group: Record<string, [string, string]>, name: string) =>
  Object.fromEntries(Object.entries(group).map(([hue, pair]) => [`--color-${name}-${hue}`, pair]));

/** Thin white porcelain from the kiln, cobalt under the glaze, light behind. */
export const potteryTheme = defineTheme({
  name: 'pottery',
  extends: cardstockTheme,
  indicators: potteryIndicators,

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

  // Four inks for code, on a well. The rest is in the theme's text colours.
  syntax: defineSyntaxTheme({
    name: 'pottery',
    tokens: {
      keyword: ['#35517f', '#efe6c4'],
      tag: ['#35517f', '#efe6c4'],
      string: ['#84443e', '#e6b9ae'],
      number: ['#614b1b', '#dccb9c'],
      constant: ['#614b1b', '#dccb9c'],
      function: ['#3a5a6d', '#c9d3c6'],
      type: ['#3a5a6d', '#c9d3c6'],
      attribute: ['#3a5a6d', '#c9d3c6'],
      variable: 'var(--color-text-primary)',
      property: 'var(--color-text-primary)',
      operator: 'var(--color-text-secondary)',
      punctuation: 'var(--color-text-secondary)',
      comment: 'var(--color-text-secondary)',
      background: 'var(--skeu-well)',
    },
  }),

  localTokens: {
    '--skeu-side-shade': '14%',
    '--skeu-rim-shade': '8%',
    '--skeu-glint': ['#ffffffd9', '#ffe6c417'],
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

    '--skeu-key': ['#fdfdfd', '#3d3d3f'],
    '--skeu-key-texture': 'none',
    '--skeu-key-sheen': 'none',
    '--skeu-key-sheen-down': 'none',
    '--skeu-travel': '2px',
    '--skeu-knob': ['#f3f4f4', '#b5b3ae'],
    '--skeu-knob-scale': '1.15',

    // A thinner wall: deeper glaze by day, more lamplight after dark.
    '--skeu-well': ['#e8eaea', '#1f1f21'],
    '--skeu-well-shade': ['#2d44552e', '#00000066'],
    '--skeu-well-rim': ['#2d44551f', '#00000040'],
    '--skeu-groove': '15px',
  },

  tokens: {
    ...dataColors(0.1, 0, {blue: [262, 0.11, 0.44, 0.63], orange: [52, 0.075, 0.66, 0.85]}),
    '--color-text-success': ['#396557', '#a9cdbd'],
    '--color-icon-primary': ['#2f4466', '#f3efe8'],
    '--color-icon-secondary': ['#546783', '#aba69e'],
    '--color-text-warning': ['#6a5b36', '#ddd0a6'],
    '--color-icon-warning': ['#ab771c', '#dcbc72'],
    '--color-text-error': ['#8a4640', '#f0c0b6'],
    '--color-success': ['#437162', '#437162'],
    '--color-warning': ['#c9b478', '#c9b478'],
    '--size-element-md': '36px',

    '--color-background-body': ['#f1f2f2', '#18181a'],
    '--color-background-surface': ['#fafafa', '#29292b'],
    '--color-background-card': ['#fafafa', '#29292b'],
    '--color-background-popover': ['#fafafa', '#313133'],
    '--color-background-muted': ['#e8eaea', '#343436'],
    '--color-background-inverted': ['#fafafa', '#39393b'],
    '--color-text-primary': ['#1f2933', '#f3efe8'],
    '--color-text-secondary': ['#48525b', '#c5c0b8'],
    '--color-text-disabled': ['#8b9196', '#77767a'],
    '--color-icon-disabled': ['#8b9196', '#77767a'],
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
    '--color-border-error': ['#a4574d', '#c9857a'],
    '--color-border-warning': ['#b08a3c', '#c9ab68'],
    '--color-border-success': ['#4d8272', '#86b3a2'],
    '--color-overlay': ['#22333c73', '#08090bb3'],
    '--color-border': ['#2d44551f', '#ffffff1a'],
    '--color-border-emphasized': ['#afb3b5', '#5c5c5e'],
    '--color-border-control': ['#a3adb0', '#6a6863'],
    '--color-skeleton': ['#e6e8e8', '#3a3a3c'],
    '--color-warning-muted': ['#f6f2e5', '#36342e'],
    '--color-on-warning-muted': ['#514729', '#e5dcc3'],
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
    ...marks,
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
    'multi-selector-option': {base: row, selected: plainly},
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
        backgroundColor: 'light-dark(#e6ebf0, #4b4c4a)',
        color: 'var(--color-text-primary)',
      },
    },
    // A stroke of glaze across the whole line; a plain wash of it where nothing is drawn.
    'field-status': {
      base: {
        width: '100%', boxSizing: 'border-box', marginBlockStart: '6px', paddingBlock: '5px', paddingInline: '12px', borderRadius: '6px',
      },
      ...Object.fromEntries((['error', 'warning', 'success'] as const).flatMap(type => ['attached', 'detached'].map(variant => [
        `variant:${variant}+type:${type}`,
        {backgroundColor: `color-mix(in srgb, var(--color-border-${type}) 16%, transparent)`, color: `var(--color-text-${type})`, boxShadow: 'none'},
      ]))),
    },
    'chat-composer': {
      base: {
        boxShadow: 'none',
        ':is(*) > [data-astryx-field-frame]': {backgroundColor: 'var(--skeu-well)', boxShadow: HOLLOW},
      },
    },

    // A porcelain rail with a fret in it, cut through and lit under the open tab.
    // The scene presses the fret into the rest of the rail; here that is plain.
    'tab-list': {
      base: {
        backgroundImage: 'linear-gradient(light-dark(#ffffffb3, #ffffff12), light-dark(#d6dbe3, #ffffff0a))',
        backgroundSize: '100% 9px',
      },
    },
    tab: {
      base: {
        transitionProperty: 'background-color',
        // A pointer brings up a little of the light, in place of a shade.
        ':is(*) > [aria-hidden]:first-child': {backgroundColor: 'transparent', backgroundImage: 'none'},
        ':is(:hover):where(:not([aria-disabled="true"]))': {color: 'var(--color-text-primary)'},
        ':is(:hover):where(:not([aria-disabled="true"])) > .astryx-tab-indicator:not([data-selected])': {opacity: '0.4'},
        ':is(:active,[data-astryx-press="on"]):where(:not([aria-disabled="true"])) > .astryx-tab-indicator:not([data-selected])': {opacity: '0.75'},
      },
      selected: {backgroundColor: 'transparent', backgroundImage: 'none', boxShadow: 'none'},
    },
    'tab-indicator': {
      base: {
        height: '9px',
        borderRadius: '3px',
        backgroundColor: 'light-dark(#7288ae, #55564f)',
        backgroundImage: FRET,
        backgroundSize: '8px 7px',
        backgroundPosition: '0 50%',
        // Whole repeats only, a hair wider or narrower to fit.
        backgroundRepeat: 'round no-repeat',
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
    'step-indicator': {base: {boxShadow: 'inset 0 0 0 1px var(--color-border)', borderRadius: '50%', ...steps}},
    'progress-bar-fill': {base: {backgroundImage: 'linear-gradient(#ffffff00, #ffffff4d 40% 60%, #ffffff00)', boxShadow: 'inset 0 0 3px #00000040'}},

    // Little dishes: a white lip, then a fine painted ring.
    avatar: {base: {borderRadius: '50%'}},
    'avatar-fallback': {base: {borderRadius: 'inherit', ...medallion}},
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
    badge: {base: {backgroundImage: 'none', borderColor: 'transparent', boxShadow: HAIR}},
    token: {base: {backgroundImage: 'none', borderColor: 'transparent', boxShadow: HAIR}},
    'status-dot': {base: {backgroundImage: 'none', boxShadow: 'none'}},
    'kbd-key': {base: {boxShadow: tile(false)}},

    'calendar-range': {base: {
        // It runs on from cell to cell, so it is shaded only above and below.
        backgroundColor: 'transparent',
        backgroundImage: 'linear-gradient(light-dark(#cfdaea, #414241), light-dark(#f0f5fc, #585955) 35% 65%, light-dark(#cfdaea, #414241))',
        boxShadow: 'none',
      }},
    'calendar-day': {selected: {...pearl, fontWeight: 'var(--font-weight-bold)'}},
    toast: {base: {...layer, color: 'var(--color-text-primary)'}},
    tooltip: {base: {backgroundImage: 'none', boxShadow: slab(1.5, 4), color: 'var(--color-text-primary)'}},
  },
});

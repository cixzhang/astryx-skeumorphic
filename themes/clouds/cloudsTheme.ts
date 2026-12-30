import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {defineSyntaxTheme} from '@astryxdesign/core/theme/syntax';
import {cardstockTheme} from 'astryx-skeuomorphic/themes/cardstock/base';
import {dataColors} from 'astryx-skeuomorphic/themes/cardstock/dataColors';
import {cloudsIndicators} from './indicators.js';
import {marks, steps} from './marks.js';

/** Lit from above, shaded below, with a soft cast. Without WebGL this is all there is. */
const puffed = [
  'inset 0 2px 3px var(--skeu-key-light)',
  'inset 0 -5px 8px -3px var(--skeu-shade)',
  '0 3px 8px var(--skeu-cast)',
].join(', ');
const pressed = ['inset 0 1px 3px var(--skeu-shade)', '0 1px 2px var(--skeu-cast)'].join(', ');
const PRESS = ':is(:active,[data-astryx-press="on"]):where(:not(:disabled,[aria-disabled="true"]))';
/** An empty tick box may stand on a panel as dark as itself, so after dark a little light lies in it. */
const moonlit = {
  ':not([data-checked="checked"], [data-checked="indeterminate"])': {
    boxShadow: 'inset 0 2px 4px light-dark(#4a59624d, #00000066), inset 0 -2px 4px light-dark(#0000, #c3d3dd4d), inset 0 0 0 20px light-dark(#0000, #b4c6d121), 0 1px 0 light-dark(#ffffff99, #ffffff26)',
  },
};
const OWN = ':is(.astryx-button):where(:not(:disabled,[aria-disabled="true"]))';
const key = {borderRadius: '999px', boxShadow: puffed, fontWeight: 'var(--font-weight-semibold)'};
const down = {boxShadow: pressed, transform: 'none', scale: 'var(--skeu-sink)'};

/** An edge with no line in it: the cloud thins out past its box. */
const feathered = (face: string) => ({
  borderColor: 'transparent',
  backgroundImage: 'none',
  boxShadow: `0 0 12px 5px ${face}, 0 14px 26px var(--skeu-cast)`,
});
/** What opens above the page is a bank too, with room left inside for its loose edge. */
const layer = (room: string) => ({
  borderColor: 'transparent',
  backgroundImage: 'none',
  padding: room,
  boxShadow: '0 0 8px 4px var(--color-background-popover), 0 12px 32px 4px var(--skeu-cast)',
});
/** A shred of cloud, thin enough to see through. */
const wisp = {
  borderRadius: '999px',
  borderColor: 'transparent',
  backgroundImage: 'none',
  backgroundColor: 'var(--skeu-wisp)',
  boxShadow: '0 0 5px 2px var(--skeu-wisp)',
};
/** Its edge lies inside its box, so the box reaches past what it opened from. */
const near = {...layer('10px'), marginInline: '-7px'};
const hollow = {boxShadow: 'inset 0 0 7px 3px var(--color-background-popover)', borderRadius: '999px'};
/** A round cloud to hold a face or a number. */
const tuft = {'--skeu-face': 'light-dark(#e9eef1, #59636a)', backgroundColor: 'var(--skeu-face)', borderColor: 'transparent', boxShadow: 'inset 0 -4px 7px -2px var(--skeu-shade)'};
const large = layer('var(--spacing-6)');

/** Clouds by low sun: enough colour to tell them apart, no more. */
const TINTS = {
  blue: ['#d9e3ee', '#33404e'], cyan: ['#d6e6ea', '#2f434a'], green: ['#dce7de', '#34433a'], orange: ['#f1e2d5', '#4a3d33'],
  pink: ['#efdee4', '#48383f'], purple: ['#e4dfed', '#3e394b'], red: ['#f0dcd9', '#4b3837'], teal: ['#d7e6e3', '#304441'],
  yellow: ['#efe8d3', '#464030'], gray: ['#e2e5e7', '#3a3f43'],
};

/** The same light on something small, which has to stand off a dark bank. */
const lift = (hex: string) => `#${[1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.8 + 36).toString(16).padStart(2, '0')).join('')}`;
const shred = (name: keyof typeof TINTS) => {
  const face = `light-dark(${TINTS[name][0]}, ${lift(TINTS[name][1])})`;
  return {'--skeu-face': face, '--skeu-wisp': face};
};
const HUES = (Object.keys(TINTS) as (keyof typeof TINTS)[]).filter(name => name !== 'gray');

/** Banks of cloud over open sky, that part where they are touched. */
export const cloudsTheme = defineTheme({
  name: 'clouds',
  indicators: cloudsIndicators,
  extends: cardstockTheme,

  palette: themePalette({accent: '#56636b', neutral: '#71797d', recipe: 'astryx-oklch-v2'}),

  typography: {
    scale: {base: 15, ratio: 1.22},
    body: {family: 'Albert Sans', fallbacks: 'system-ui, -apple-system, "Segoe UI", sans-serif'},
    heading: {family: 'Albert Sans', fallbacks: 'system-ui, -apple-system, "Segoe UI", sans-serif', weight: 'semibold'},
  },
  motion: {fast: 180, medium: 380, slow: 900, ratio: 0.75},

  // Four inks for code, on a well. The rest is in the theme's text colours.
  syntax: defineSyntaxTheme({
    name: 'clouds',
    tokens: {
      keyword: ['#5a4a74', '#cbbde4'],
      tag: ['#5a4a74', '#cbbde4'],
      string: ['#33584f', '#a3cfc3'],
      number: ['#7a4538', '#ecbcae'],
      constant: ['#7a4538', '#ecbcae'],
      function: ['#2f536f', '#a9c8e2'],
      type: ['#2f536f', '#a9c8e2'],
      attribute: ['#2f536f', '#a9c8e2'],
      variable: 'var(--color-text-primary)',
      property: 'var(--color-text-primary)',
      operator: 'var(--color-text-secondary)',
      punctuation: 'var(--color-text-secondary)',
      comment: 'var(--color-text-secondary)',
      background: 'var(--skeu-well)',
    },
  }),

  localTokens: {
    // For the scene: the sky, the underside of a cloud, and the light behind one.
    '--skeu-sky-high': ['#a9bdca', '#090d13'],
    '--skeu-sky-low': ['#c3d0d8', '#10151b'],
    '--skeu-shade-cloud': ['#ccd3d7', '#1f2326'],
    '--skeu-lining': ['#f8dc9c', '#cfd9df'],
    '--skeu-wisp': ['#ffffff9e', '#8f9ca333'],
    '--skeu-sink': '0.97',

    '--skeu-glint': ['#ffffff', '#ffffff1f'],
    '--skeu-key-light': ['#ffffff', '#ffffff47'],
    '--skeu-shade': ['#5b6a7333', '#00000059'],
    '--skeu-cast': ['#4a59622e', '#00000073'],
    '--skeu-ground-texture': 'none',
    '--skeu-sheet-texture': 'none',
    '--skeu-sheet-sheen': 'none',
    '--skeu-sheet-depth': '0px',
    '--skeu-layer-depth': '0px',
    '--skeu-sheet-side': ['#ffffff00', '#ffffff00'],
    '--skeu-tint': '0%',
    '--skeu-edge': ['#4a596200', '#ffffff00'],
    '--skeu-score': ['#4a596229', '#ffffff1f'],
    '--skeu-key': ['#fbfcfc', '#5a6166'],
    '--skeu-key-texture': 'none',
    '--skeu-key-sheen': 'none',
    '--skeu-key-sheen-down': 'none',
    '--skeu-travel': '0px',
    '--skeu-knob': ['#ffffff', '#f2f5f6'],
    '--skeu-knob-scale': '1.3',
    '--skeu-well': ['#d6dde1', '#15191c'],
    '--skeu-well-shade': ['#4a59624d', '#00000099'],
    '--skeu-well-rim': ['#4a596200', '#ffffff00'],
    '--skeu-groove': '12px',
  },

  tokens: {
    ...dataColors(0.1, 0, {blue: [246, 0.065, 0.47, 0.72], orange: [50, 0.105, 0.66, 0.9]}),
    '--color-success-muted': ['#d9e8e0', '#40564b'],
    '--color-on-error-muted': ['#74362f', '#f2cbc3'],
    '--color-on-success-muted': ['#2f5c46', '#c0dfcd'],
    '--color-on-info-muted': ['#2f5273', '#c3daee'],
    // Weather light: the hues of the coloured clouds, deep enough to read.
    '--color-icon-secondary': ['#5c6c75', '#a9b6bd'],
    '--color-icon-disabled': ['#8a979e', '#56626a'],
    '--color-icon-accent': ['#46606f', '#cbdbe4'],
    '--color-icon-error': ['#a1524b', '#e2aaa1'],
    '--color-icon-success': ['#3f7a64', '#9dc8b6'],
    '--color-icon-warning': ['#ab842f', '#dfc583'],
    '--color-icon-info': ['#41719a', '#a3c6e2'],
    '--color-text-info': ['#2f5273', '#b4d2ec'],
    '--color-text-blue': ['#2f5273', '#cce0f2'],
    '--color-icon-blue': ['#41719a', '#a3c6e2'],
    '--color-text-cyan': ['#245663', '#c5e4ed'],
    '--color-icon-cyan': ['#3a7d90', '#98cbd9'],
    '--color-text-green': ['#2f5c46', '#cbe7d6'],
    '--color-icon-green': ['#3f7a64', '#9dc8b6'],
    '--color-text-orange': ['#7a4322', '#f5d9c1'],
    '--color-icon-orange': ['#a8683a', '#dfb088'],
    '--color-text-pink': ['#7a3f59', '#f4d4e1'],
    '--color-icon-pink': ['#a65f7f', '#dfabc0'],
    '--color-text-purple': ['#57468a', '#dfd8f3'],
    '--color-icon-purple': ['#7765a8', '#bfb1e2'],
    '--color-text-red': ['#86403b', '#f6d5cf'],
    '--color-icon-red': ['#a1524b', '#e2aaa1'],
    '--color-text-teal': ['#21584f', '#c2e7df'],
    '--color-icon-teal': ['#377b70', '#93c9bd'],
    '--color-text-yellow': ['#65501c', '#f2e2b6'],
    '--color-icon-yellow': ['#ab842f', '#dfc583'],
    '--color-background-body': ['#f3f5f5', '#30363a'],
    '--color-background-surface': ['#f7f8f8', '#34393c'],
    '--color-background-card': ['#fcfdfd', '#454c51'],
    '--color-background-popover': ['#fcfdfd', '#454c51'],
    '--color-background-inverted': ['#fbfcfc', '#454c50'],
    '--color-background-muted': ['#d6dde1', '#15191c'],
    '--color-overlay': ['#c3cdd3a6', '#080a0cb3'],
    '--color-text-primary': ['#20272b', '#f3f5f6'],
    '--color-text-secondary': ['#3f494f', '#c5ced3'],
    '--color-icon-primary': 'var(--color-text-primary)',
    '--color-text-accent': ['#33424b', '#dbe4e8'],
    // Storm cloud by day, and by night the one the moon is on.
    '--color-accent': ['#46545d', '#d7dfe3'],
    '--color-on-accent': ['#ffffff', '#1a2024'],
    '--color-accent-muted': ['#dbe1e5', '#565e63'],
    '--focus-outline-color': 'var(--color-text-accent)',
    '--color-error': ['#8c4a45', '#e0b0a8'],
    '--color-on-error': ['#ffffff', '#2b1917'],
    '--color-text-error': ['#86403b', '#f2c1b9'],
    '--color-border-error': ['#a5554e', '#e0a39a'],
    '--color-success': ['#46705f', '#9fc7b6'],
    '--color-text-success': ['#33614f', '#abd2c1'],
    '--color-warning': ['#c3a764', '#d8c084'],
    '--color-text-warning': ['#655428', '#e2cf9c'],
    '--color-border': ['#4a596229', '#ffffff24'],
    '--color-border-control': ['#7f8c9466', '#89959b33'],
    // Marks are drawn in it, and lie on a grey sky.
    '--color-border-emphasized': ['#6b7d8899', '#8d9ba473'],
    '--size-element-md': '36px',
    '--radius-inner': '10px',
    '--radius-element': '18px',
    '--radius-container': '34px',
    '--shadow-low': '0 4px 12px var(--skeu-cast)',
    '--shadow-med': '0 10px 26px var(--skeu-cast)',
    '--shadow-high': '0 22px 54px var(--skeu-cast)',
  },

  components: {
    card: {
      // The feathered edge takes some of the room, so there is more of it.
      base: {...feathered('var(--color-background-card)'), padding: 'var(--spacing-5)'},
      'variant:muted': {boxShadow: 'inset 0 3px 8px var(--skeu-well-shade)'},
      ...Object.fromEntries(Object.entries(TINTS).map(([name, [light, dark]]) => [`variant:${name}`, {backgroundColor: `light-dark(${light}, ${dark})`, boxShadow: `0 0 12px 5px light-dark(${light}, ${dark}), 0 14px 26px var(--skeu-cast)`}])),
    },
    'clickable-card': {base: {...feathered('var(--color-background-card)'), padding: 'var(--spacing-5)'}},
    'selectable-card': {base: {...feathered('var(--color-background-card)'), padding: 'var(--spacing-5)'}, 'selected:true': {boxShadow: '0 0 12px 5px var(--color-background-card), 0 0 0 7px var(--skeu-lining), 0 14px 26px var(--skeu-cast)', transform: 'none'}},
    banner: {base: {...feathered('var(--color-background-card)'), borderRadius: 'var(--radius-element)'}},
    // Weather under the field, with no edges. Where nothing is drawn, a fading wash of its colour.
    'field-status': Object.fromEntries((['error', 'warning', 'success'] as const).flatMap(type => {
      const wash = {backgroundColor: 'transparent', backgroundImage: `linear-gradient(var(--color-${type}-muted), transparent)`, borderRadius: '0 0 14px 14px', boxShadow: 'none', color: `light-dark(var(--color-text-${type}), color-mix(in srgb, var(--color-text-${type}) 70%, #fff))`};
      return [
        [`variant:attached+type:${type}`, {...wash, marginBlockStart: '-3px', padding: '10px 14px 12px'}],
        [`variant:detached+type:${type}`, {...wash, width: 'fit-content', maxWidth: '100%', boxSizing: 'border-box', marginBlockStart: '2px', padding: '7px 34px 9px 14px'}],
      ];
    })),
    'banner-icon': {
      'status:warning': {color: 'light-dark(#9a6f10, #dfc583)'},
      'status:error': {color: 'var(--color-icon-error)'},
      'status:success': {color: 'var(--color-icon-success)'},
      'status:info': {color: 'var(--color-icon-info)'},
    },
    button: {base: {...key, transitionProperty: 'scale, box-shadow, background-color, color, opacity', [PRESS]: down}},
    'toggle-button': {
      base: {[OWN]: key, [OWN + PRESS]: down},
      'isPressed:true': {
        [OWN]: {'--skeu-face': 'var(--color-accent)', backgroundColor: 'var(--color-accent)', color: 'var(--color-on-accent)', boxShadow: pressed, transform: 'none'},
        [`${OWN}:hover`]: {backgroundColor: 'var(--color-accent)', boxShadow: pressed, transform: 'none'},
      },
    },
    'segmented-control': {base: {borderRadius: '999px'}},
    'segmented-control-item': {base: {borderRadius: '999px'}, selected: {boxShadow: puffed}},
    'pagination-item': {base: {minWidth: 'var(--size-element-md)', borderRadius: '999px'}, selected: {boxShadow: puffed}},
    'checkbox-indicator': {base: {borderRadius: '8px', '--border-width': '0px', ...moonlit}},
    'radio-indicator': {base: {'--border-width': '0px', ...moonlit}},
    dialog: {base: large},
    drawer: {base: large},
    'bottom-sheet': {base: large},
    ...Object.fromEntries(['popover', 'hover-card', 'context-menu', 'selector-popup', 'multi-selector-popup', 'complex-selector-popup', 'typeahead-popup'].map(name => [name, {base: near}])),
    // It lies in a popover, which is the cloud.
    'dropdown-menu': {base: {boxShadow: 'none', backgroundColor: 'transparent', backgroundImage: 'none'}, 'presentation:popover': {boxShadow: 'none'}},
    tooltip: {base: {borderColor: 'transparent', backgroundImage: 'none', boxShadow: near.boxShadow}},
    toast: {base: {borderColor: 'transparent', backgroundImage: 'none', boxShadow: near.boxShadow, color: 'var(--color-text-primary)'}},
    'chat-message-bubble': {
      'variant:filled': {'--skeu-face': 'var(--skeu-key)', backgroundColor: 'var(--skeu-face)', backgroundImage: 'none', borderColor: 'transparent', borderRadius: '22px', boxShadow: puffed},
      'variant:filled+sender:user': {'--skeu-face': 'light-dark(#d5dce0, #434a4f)'},
    },
    'chat-composer': {base: {boxShadow: 'none'}},
    token: {base: {...wisp, '--skeu-face': 'light-dark(#ffffff, #59636a)'}, ...Object.fromEntries(HUES.map(name => [`color:${name}`, shred(name)]))},
    badge: {
      base: {...wisp, '--skeu-wisp': 'light-dark(#dce5ea99, #8f9ca333)', '--skeu-face': 'light-dark(#e6edf1, #59636a)'},
      ...Object.fromEntries(HUES.map(name => [`variant:${name}`, shred(name)])),
      'variant:info': shred('blue'), 'variant:success': shred('green'), 'variant:warning': shred('yellow'), 'variant:error': shred('red'),
    },
    'kbd-key': {base: {borderRadius: '10px'}},
    avatar: {base: {...tuft, borderRadius: '50%'}},
    'avatar-fallback': {base: {backgroundColor: 'transparent', color: 'var(--color-text-primary)'}},
    'avatar-group-overflow': {base: tuft},
    // The chosen row is a thin place in the cloud, with no line round it.
    'selector-option-row': {selected: hollow},
    'multi-selector-option': {selected: hollow},
    'dropdown-menu-item': {base: {':active:where(:not(:disabled,[aria-disabled="true"]))': hollow}},
    'calendar-day': {selected: {borderRadius: '50%', boxShadow: 'none'}},
    'calendar-range': {base: {boxShadow: 'none'}},
    'step-bar': {base: {':is([data-orientation="horizontal"] *)': {height: '8px', borderRadius: '999px'}}},
    ...marks,
    'step-indicator': {base: {borderRadius: '50%', ...steps}, 'progress:completed': {'--skeu-face': 'var(--color-accent)'}},
    'radio-indicator-dot': {base: {boxShadow: '0 0 3px 1px var(--color-on-accent)', scale: '0.8'}},
    'status-dot': {base: {backgroundImage: 'none', boxShadow: '0 0 4px 1px var(--skeu-cast)'}},
    divider: {
      'orientation:horizontal': {boxShadow: 'none', backgroundImage: 'none', maskImage: 'linear-gradient(90deg, #0000, #000 12% 88%, #0000)'},
      'orientation:vertical': {boxShadow: 'none', backgroundImage: 'none', maskImage: 'linear-gradient(#0000, #000 12% 88%, #0000)'},
    },
    tab: {selected: {backgroundColor: 'transparent', backgroundImage: 'none', boxShadow: 'none'}},
    // Anything painted on the strip would keep the scene from drawing the line on it.
    'tab-list': {base: {backgroundImage: 'none'}},
    'tab-indicator': {base: {backgroundColor: 'var(--color-text-accent)', '--skeu-face': 'var(--color-text-accent)', height: '5px', borderRadius: '5px'}},
    'progress-bar-fill': {base: {borderRadius: '999px', boxShadow: 'none'}},
  },

  adaptations: {
    rules: [{when: {motion: 'reduce'}, value: {localTokens: {'--skeu-sink': '1'}}}],
  },
});

import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme} from '@astryxdesign/core/theme';
import {defineSyntaxTheme} from '@astryxdesign/core/theme/syntax';
import {cardstockTheme} from 'astryx-skeuomorphic/themes/cardstock/base';

const ENABLED = ':where(:not(:disabled,[aria-disabled="true"]))';
const DISABLED = ':is(:disabled,[aria-disabled="true"])';
const OWN = ':is(.astryx-button)';
/** The box inside a drawer or sheet that carries its contents. */
const BODY = ':where(*) > div:not(.astryx-bottom-sheet-handle)';

const SANS = '"DIN Alternate", system-ui, sans-serif';

/**
 * A cap in its cut-out. The cut-out is a shadow, so it moves back by as much
 * as the cap moves down. Both lists match, so the browser can go between them.
 */
const cutOut = (isDown: boolean) =>
  [
    `inset 0 1px 0 ${isDown ? 'transparent' : 'var(--skeu-key-light)'}`,
    `inset 0 ${isDown ? '2px 3px' : '-1px 0'} var(--skeu-shade)`,
    `0 ${isDown ? '0px' : '2px'} 0 0 color-mix(in oklab, var(--skeu-face), black var(--skeu-side-shade))`,
    `0 ${isDown ? '-2px' : '0px'} 0 1px light-dark(#4b4d50, #000000)`,
    `0 ${isDown ? '0px' : '2px'} 0 1px light-dark(#6b6e70, #000000)`,
    `0 ${isDown ? '0px' : '2px'} 0 2px var(--skeu-light)`,
    `0 ${isDown ? '0px 0px' : '5px 5px'} 0 var(--skeu-cast)`,
  ].join(', ');

const up = {backgroundImage: 'var(--skeu-key-sheen)', backgroundBlendMode: 'normal', boxShadow: cutOut(false)};
const down = {
  backgroundImage: 'var(--skeu-key-sheen-down)',
  boxShadow: cutOut(true),
  transform: 'translateY(var(--skeu-travel))',
};
const off = {
  ...up,
  boxShadow: '0 0 0 1px var(--skeu-edge)',
  transform: 'none',
};

/** The other finish: black caps on a silver panel, silver caps on a black one. */
const contrastCap = {'--skeu-face': 'var(--skeu-key-contrast)', color: 'var(--skeu-key-contrast-ink)'};

/** A lit scale behind glass, warm as a tuning dial. */
const display = {'--skeu-well': 'var(--skeu-display)', backgroundColor: 'var(--skeu-display)'};

/**
 * A milled plate that floats. The light catches its top chamfer and a hairline
 * runs round the rest. Under the foot you see the plate's own thickness, and
 * the shadow starts from there.
 */
const plate = (depth: number, level: 'med' | 'high') =>
  [
    'inset 0 1px 0 var(--skeu-key-light)',
    'inset 0 0 0 1px var(--skeu-chamfer)',
    'inset 0 -1px 0 var(--skeu-shade)',
    '0 0 0 0.5px var(--skeu-edge)',
    `0 ${depth}px 0 0 var(--skeu-plate-side)`,
    `0 ${depth}px 0 0.5px var(--skeu-edge)`,
    `var(--shadow-${level})`,
  ].join(', ');
const floating = (depth: number, level: 'med' | 'high') => ({
  backgroundBlendMode: 'normal',
  boxShadow: plate(depth, level),
});

/** A plate that comes in from the side shows its thickness on its free edge. */
const slidIn = (x: 1 | -1) => ({
  backgroundBlendMode: 'normal',
  boxShadow: `inset ${x}px 0 0 var(--skeu-key-light), ${-3 * x}px 0 0 0 var(--skeu-plate-side), ${-3 * x}px 0 0 0.5px var(--skeu-edge), var(--shadow-high)`,
});

/** The studio light on a part that lies over the plate. */
const lit = {backgroundImage: 'var(--skeu-sheet-sheen)'};

/** A position in a list: a shallow pocket milled in the plate, deeper when pressed. */
const pocket = {
  backgroundColor: 'light-dark(#0000000f, #00000047)',
  boxShadow: 'inset 0 1px 2px var(--skeu-shade), 0 1px 0 var(--skeu-light)',
};
const pressedPocket = {
  backgroundColor: 'light-dark(#0000001f, #00000070)',
  boxShadow: 'inset 0 2px 3px var(--skeu-well-shade), 0 1px 0 var(--skeu-light)',
};
const position = {
  [`:hover${ENABLED}`]: pocket,
  [`:focus-visible${ENABLED}`]: pocket,
  [`:active${ENABLED}`]: pressedPocket,
};

/**
 * A small lit readout, let into a plate that shows as a narrow frame round it.
 * The frame is drawn inside the box, so nothing that clips the box can cut it.
 */
const readout = (frame: number, depth: number, level: 'med' | 'high') => ({
  backgroundImage:
    'radial-gradient(90% 140% at 50% 120%, color-mix(in srgb, var(--skeu-bulb) 26%, transparent), transparent)',
  backgroundBlendMode: 'normal',
  boxShadow: [
    'inset 0 1px 0 var(--skeu-key-light)',
    'inset 0 -1px 0 var(--skeu-shade)',
    `inset 0 0 0 ${frame}px var(--skeu-frame)`,
    `inset 0 0 0 ${frame + 0.5}px var(--skeu-well-rim)`,
    `inset 0 1px 3px ${frame}px var(--skeu-well-shade)`,
    '0 0 0 0.5px var(--skeu-edge)',
    `0 ${depth}px 0 0 var(--skeu-plate-side)`,
    `0 ${depth}px 0 0.5px var(--skeu-edge)`,
    `var(--shadow-${level})`,
  ].join(', '),
});

/** A small lamp that is off. */
const lens = {'--skeu-well': 'var(--skeu-lens)', backgroundColor: 'var(--skeu-lens)'};

/** Metal turned on a lathe: light lies across it in two fans. */
const TURNED = [
  // The rim: two crescents, so it follows the circle whatever box this is in.
  'radial-gradient(closest-side at 50% calc(50% + 0.7px), transparent calc(100% - 0.6px), light-dark(#ffffff, #ffffff70))',
  'radial-gradient(closest-side at 50% calc(50% - 0.7px), transparent calc(100% - 0.6px), light-dark(#00000045, #000000a0))',
  'radial-gradient(circle, light-dark(#d4d5d6, #5b5d60) 0 6%, transparent 22%)',
  'conic-gradient(from -34deg, light-dark(#f4f4f4, #7b7e81), light-dark(#c3c5c6, #36383a) 13%, light-dark(#bfc1c2, #323436) 22%, light-dark(#dcddde, #54575a) 32%, light-dark(#c0c2c3, #333537) 41%, light-dark(#eeeeef, #707376) 50%, light-dark(#c3c5c6, #36383a) 63%, light-dark(#bcbec0, #303234) 72%, light-dark(#d9dadb, #525558) 82%, light-dark(#c0c2c3, #333537) 90%, light-dark(#f4f4f4, #7b7e81))',
].join(', ');
const turned = {
  backgroundImage: TURNED,
  color: 'var(--color-text-primary)',
  fontWeight: '600',
};

/** Small printed labels: flat colour, no outline to speak of. */
const label = {
  borderRadius: '3px',
  backgroundImage: 'none',
  boxShadow: 'inset 0 1px 0 light-dark(#ffffff66, #ffffff14), 0 0 0 1px light-dark(#0000000f, #00000040)',
};

const led = (color: string) => ({
  backgroundColor: color,
  backgroundImage: 'radial-gradient(circle at 50% 42%, rgb(255 238 222 / 0.7), transparent 52%)',
  boxShadow: `0 0 0 1.5px light-dark(#2a2b2d, #000), 0 1px 0 2px var(--skeu-light), 0 0 6px 2px color-mix(in srgb, ${color} 35%, transparent)`,
});

/** Silver aluminium by day, black anodised in the evening. */
export const hifiTheme = defineTheme({
  name: 'hifi',
  extends: cardstockTheme,

  palette: themePalette({
    accent: '#c8410f',
    neutral: '#6f7274',
    recipe: 'astryx-oklch-v2',
  }),

  typography: {
    scale: {base: 15, ratio: 1.2},
    body: {family: 'Barlow', fallbacks: SANS},
    heading: {family: 'Barlow', fallbacks: SANS, weight: 'semibold'},
  },
  // Metal parts stop dead.
  motion: {fast: 60, medium: 190, slow: 480, ratio: 0.75},

  // Four inks for code, on a well. The rest is in the theme's text colours.
  syntax: defineSyntaxTheme({
    name: 'hifi',
    tokens: {
      keyword: '#f0a35e',
      tag: '#f0a35e',
      string: '#b9d39a',
      number: '#e8c070',
      constant: '#e8c070',
      function: '#a9c7dc',
      type: '#a9c7dc',
      attribute: '#a9c7dc',
      variable: '#ececeb',
      property: '#ececeb',
      operator: '#b9bcbe',
      punctuation: '#b9bcbe',
      comment: '#b9bcbe',
      background: 'var(--skeu-well)',
    },
  }),

  localTokens: {
    '--skeu-rim-shade': '45%',
    '--skeu-side-shade': '38%',
    '--skeu-light': ['#ffffffb3', '#ffffff1f'],
    '--skeu-key-light': ['#ffffffcc', '#ffffff33'],
    '--skeu-shade': ['#0000001f', '#00000066'],
    '--skeu-cast': ['#0000002e', '#0000008c'],

    '--skeu-ground-texture': 'none',
    '--skeu-sheet-texture': 'none',
    // The studio light, stretched across the grain into soft columns.
    '--skeu-sheet-sheen':
      'radial-gradient(48% 420% at 27% 50%, light-dark(#ffffff6b, #ffffff14), transparent), radial-gradient(26% 420% at 92% 50%, light-dark(#ffffff3d, #ffffff0a), transparent)',
    '--skeu-sheet-depth': '1px',
    '--skeu-sheet-side': ['#9b9d9f', '#000000'],
    '--skeu-edge': ['#0000001f', '#00000080'],
    /** What floats above the page: its chamfer, its thickness, a readout's frame. */
    '--skeu-chamfer': ['#ffffff4d', '#ffffff0d'],
    '--skeu-plate-side': ['#a4a6a8', '#1a1c1d'],
    '--skeu-frame': ['#d3d4d6', '#2f3234'],
    '--skeu-score': ['#00000038', '#000000b3'],

    '--skeu-key': ['#d9dadb', '#333538'],
    '--skeu-key-contrast': ['#2b2d2f', '#cfd1d3'],
    '--skeu-key-contrast-ink': ['#f6f6f5', '#17181a'],
    '--skeu-key-sheen':
      'linear-gradient(rgb(255 255 255 / 0.1), transparent 55%, rgb(0 0 0 / 0.06))',
    '--skeu-key-sheen-down': 'linear-gradient(rgb(0 0 0 / 0.16), rgb(0 0 0 / 0.05) 40%)',
    '--skeu-travel': '2px',
    '--skeu-knob': ['#dcdddf', '#b9bcbf'],
    '--skeu-knob-scale': '1.05 1.3',

    '--skeu-well': ['#3a3c3e', '#0c0d0d'],
    '--skeu-well-shade': ['#00000040', '#000000b3'],
    '--skeu-well-rim': ['#00000033', '#000000'],
    '--skeu-groove': '9px',
    /** Every display's face, and the bulb behind it. */
    '--skeu-display': ['#f3ecda', '#16130f'],
    '--skeu-bulb': ['#ffe3b0', '#ffdca0'],
    '--skeu-lens': ['#c2c3c1', '#121110'],
    /** The light pipe in a slider's slot. It has to hold its own in daylight. */
    '--skeu-pipe': ['#efb650', '#ffd592'],
  },

  tokens: {
    '--color-background-body': ['#cdcecf', '#151617'],
    '--color-background-surface': ['#dcddde', '#1e2021'],
    '--color-background-card': ['#dbdcdd', '#202224'],
    '--color-background-popover': ['#e2e3e4', '#292b2d'],
    '--color-background-muted': ['#bfc1c2', '#0f1011'],
    '--color-background-inverted': ['#f3ecda', '#211d17'],
    '--color-background-error-inverted': ['#8f2118', '#9c3227'],
    '--color-text-primary': ['#191a1b', '#ececeb'],
    '--color-text-secondary': ['#44474a', '#abaeb0'],
    '--color-text-disabled': ['#85888a', '#66696c'],
    '--color-icon-disabled': ['#85888a', '#66696c'],
    '--color-icon-secondary': ['#54585b', '#96999c'],
    '--color-icon-accent': ['#a8350a', '#ff8a5c'],
    '--color-accent': ['#c8410f', '#ff7440'],
    '--color-on-accent': ['#ffffff', '#2a0c02'],
    '--color-text-accent': ['#8f2c08', '#ff9a70'],
    '--color-error': ['#a3241a', '#b8392d'],
    '--color-on-error': ['#ffffff', '#ffffff'],
    '--color-overlay': ['#1a1b1c80', '#000000a6'],
    '--color-accent-muted': ['#e3d3cc', '#40261b'],
    '--color-skeleton': ['#c3c5c6', '#313335'],
    '--focus-outline-color': ['#c8410f', '#ff7440'],
    '--color-border': ['#00000021', '#00000073'],
    '--color-border-emphasized': ['#a6a9ab', '#4a4d50'],
    '--color-border-control': ['#8f9294', '#4a4d50'],

    // Cards dyed in the anodising bath. Champagne, sky, rose and so on.
    '--color-background-yellow': ['#dcd2ba', '#2c281e'],
    '--color-background-orange': ['#dfcdbd', '#30261f'],
    '--color-background-pink': ['#dfcfce', '#2f2425'],
    '--color-background-red': ['#dfcac7', '#322221'],
    '--color-background-purple': ['#d4d0dd', '#27252f'],
    '--color-background-blue': ['#cbd4dc', '#1f262d'],
    '--color-background-cyan': ['#c8d6da', '#1d282b'],
    '--color-background-teal': ['#c8d7d3', '#1d2927'],
    '--color-background-green': ['#cdd7ca', '#212921'],
    '--color-background-gray': ['#cfd0d1', '#2a2c2e'],

    '--radius-inner': '2px',
    '--radius-element': '4px',
    '--radius-container': '7px',
    '--radius-chat': '7px',

    '--shadow-low':
      '0 1px 2px light-dark(#0000003d, #000000a6), 0 4px 8px light-dark(#0000001f, #00000066)',
    '--shadow-med':
      '0 2px 3px light-dark(#00000038, #000000a6), 0 10px 20px light-dark(#0000002e, #00000080)',
    '--shadow-high':
      '0 3px 5px light-dark(#00000033, #000000a6), 0 26px 52px light-dark(#0000004d, #000000b3)',
  },

  components: {
    // Latched home. The box ticked on it says the rest.
    'selectable-card': {
      base: {':hover': {transform: 'none', boxShadow: 'inset 0 1px 0 var(--skeu-light), var(--shadow-low)'}},
      'selected:true': {
        transform: 'translateY(1px)',
        boxShadow: 'inset 0 2px 4px var(--skeu-shade), 0 0 0 1.5px light-dark(#6d7072, #000), 0 1px 0 2px var(--skeu-light)',
      },
    },
    'clickable-card': {
      base: {':hover': {transform: 'none', boxShadow: 'inset 0 1px 0 var(--skeu-light), var(--shadow-low)'}},
    },
    card: {'variant:muted': {'--skeu-well': 'var(--color-background-muted)'}},
    banner: Object.fromEntries(
      ['info', 'success', 'warning', 'error'].map(status => [
        `status:${status}`,
        {'--color-warning-muted': 'light-dark(#f2c14e2e, #ffb8300f)', backgroundColor: 'var(--skeu-display)', borderRadius: 'var(--radius-element)', boxShadow: 'inset 0 2px 3px var(--skeu-well-shade), 0 1px 0 var(--skeu-light)'},
      ]),
    ),

    ...Object.fromEntries(
      ['dialog', 'popover', 'hover-card', 'dropdown-menu', 'context-menu', 'selector-popup', 'multi-selector-popup', 'complex-selector-popup', 'typeahead-popup']
        .map(name => [name, {base: name === 'dialog' ? floating(4, 'high') : floating(3, 'med')}]),
    ),
    // Its body is painted too, so the light has to fall on that.
    drawer: {base: {[BODY]: lit}, 'side:start': slidIn(-1), 'side:end': slidIn(1)},
    'mobile-nav-drawer': {'side:start': slidIn(-1), 'side:end': slidIn(1)},
    // It rests on the foot of the window, so only its top edge is in sight.
    'bottom-sheet': {
      base: {
        backgroundBlendMode: 'normal',
        boxShadow: 'inset 0 1px 0 var(--skeu-key-light), inset 0 0 0 1px var(--skeu-chamfer), 0 0 0 0.5px var(--skeu-edge), var(--shadow-high)',
        [BODY]: lit,
      },
    },
    // Words scroll away under the handle, so it is a piece of the same plate.
    'bottom-sheet-handle': {
      base: {...lit, backgroundColor: 'var(--color-background-surface)', maskImage: 'linear-gradient(#000 70%, transparent)'},
    },
    toast: {base: readout(4, 3, 'high')},
    tooltip: {base: {...readout(2, 2, 'med'), color: 'var(--color-text-primary)'}},

    'dropdown-menu-item': {base: position},
    'tab-menu-item': {base: position},
    'typeahead-option': {base: position},
    'multi-selector-option': {base: position, selected: {boxShadow: 'none'}},
    // The lamp marks the chosen row, so only the one under the pointer sinks.
    'selector-option-row': {
      base: position,
      selected: {fontWeight: '500', boxShadow: 'none'},
      'highlighted:highlighted': pocket,
    },
    // A lamp beside the chosen one. Forced colours bring the tick back.
    'selector-check': {
      base: {
        color: 'transparent',
        backgroundImage:
          'radial-gradient(circle, #ffe3cf 0 0.5px, var(--color-accent) 2.5px 3.2px, light-dark(#2a2b2d, #000) 3.8px 4.6px, var(--skeu-light) 5.2px, transparent 5.8px), radial-gradient(circle, color-mix(in srgb, var(--color-accent) 45%, transparent), transparent 65%)',
      },
    },

    button: {
      base: {
        ...up,
        fontWeight: '500',
        [`:active${ENABLED}`]: down,
        [DISABLED]: off,
      },
      'variant:primary': contrastCap,
      'variant:destructive': {'--skeu-face': 'var(--color-error)', color: 'var(--color-on-error)'},
    },
    'toggle-button': {
      base: {
        [OWN]: {...up},
        [`${OWN}:active${ENABLED}`]: down,
        [OWN + DISABLED]: off,
      },
      'isPressed:true': {
        [OWN]: {...down, color: 'var(--color-text-primary)'},
        [`${OWN}:hover`]: down,
      },
    },
    'segmented-control': {base: {'--skeu-well': 'var(--color-background-muted)', backgroundColor: 'var(--color-background-muted)'}},
    tab: {
      selected: {backgroundColor: 'transparent', backgroundImage: 'none', boxShadow: 'none'},
    },
    'tab-list': {
      base: {
        backgroundImage: 'linear-gradient(var(--skeu-score), var(--skeu-score)), linear-gradient(var(--skeu-light), var(--skeu-light))',
        backgroundPosition: '0 calc(100% - 1px), 0 100%',
        backgroundSize: '100% 1px, 100% 1px',
      },
    },
    'tab-indicator': {base: {height: '3px', borderRadius: '1px'}},

    ...Object.fromEntries(
      ['text-input', 'text-area', 'number-input', 'date-input', 'date-range-input', 'time-input', 'typeahead', 'tokenizer']
        .map(name => [name, {base: display}]),
    ),
    // The dashes are printed on the glass, clear of its edge.
    'file-input': {
      base: display,
      'mode:dropzone': {borderColor: 'transparent', outline: '1px dashed light-dark(#00000059, #ffffff38)', outlineOffset: '-8px'},
    },
    selector: {'variant:input': display},
    'multi-selector': {'variant:input': display},

    // A fader cap, taller than it is wide, with a painted line.
    'slider-thumb': {
      base: {
        borderRadius: '3px',
        backgroundImage:
          'linear-gradient(90deg, transparent calc(50% - 1px), var(--color-accent) 0 calc(50% + 1px), transparent 0), linear-gradient(90deg, #ffffff59, #00000014 22%, #0000001a 48%, #ffffff40 78%, #00000038)',
        backgroundBlendMode: 'normal',
      },
      'orientation:vertical': {
        scale: '1.3 1.05',
        backgroundImage:
          'linear-gradient(transparent calc(50% - 1px), var(--color-accent) 0 calc(50% + 1px), transparent 0), linear-gradient(#ffffff59, #00000014 22%, #0000001a 48%, #ffffff40 78%, #00000038)',
      },
    },
    'progress-bar-track': {base: {'--skeu-well': '#0f0f10', backgroundColor: '#0f0f10', borderRadius: '2px'}},
    'progress-bar-fill': {
      base: {
        borderRadius: '1px',
        backgroundImage: 'repeating-linear-gradient(90deg, transparent 0 4px, #0f0f10 4px 5.5px)',
        boxShadow: 'none',
      },
      'variant:accent': {backgroundColor: 'var(--skeu-bulb)'},
    },
    // A frosted lens. Dark ones would look ticked on a silver panel.
    'checkbox-indicator': {base: {borderRadius: '3px', ...lens}},
    'radio-indicator': {base: lens},

    avatar: {base: {boxShadow: '0 1px 2px var(--skeu-cast)'}},
    // Each stands clear of the next by a ring of the chassis behind them.
    'avatar-group': {base: {'--color-background-surface': 'var(--color-background-body)'}},
    'avatar-fallback': {base: turned},
    'avatar-group-overflow': {base: turned},
    badge: {base: label},
    token: {base: label, 'color:default': {backgroundColor: 'light-dark(#d9dadb, #34373a)', color: 'var(--color-text-primary)'}},
    // ---- Larger parts ---------------------------------------------------------
    'calendar-day': {
      selected: {
        '--skeu-face': 'var(--skeu-key-contrast)',
        color: 'var(--skeu-key-contrast-ink)',
        boxShadow: 'inset 0 1px 0 #ffffff59, inset 0 -1px 0 #00000040, 0 1px 3px var(--skeu-cast)',
      },
    },
    'calendar-range': {base: {backgroundColor: 'light-dark(#0000001a, #00000059)', backgroundImage: 'linear-gradient(var(--skeu-shade), transparent 4px)', boxShadow: '0 1px 0 var(--skeu-light)'}},
    'step-bar': {
      base: {
        '--color-accent': 'light-dark(#efb650, #d1ab70)',
        height: '4px',
        borderRadius: '2px',
        backgroundColor: 'light-dark(#a3a5a7, #060606)',
        boxShadow: '0 1px 0 var(--skeu-light), 0 0 0 0.5px light-dark(#00000040, #000)',
      },
    },
    // The message box is a display like any other field.
    'chat-composer': {
      base: {
        '--color-background-popover': 'light-dark(#f3ecda, #211d17)', '--skeu-well': 'var(--color-background-popover)',
        boxShadow: 'none',
        '--shadow-low': 'inset 0 2px 3px var(--skeu-well-shade), inset 0 0 0 1px var(--skeu-well-rim), 0 1px 0 var(--skeu-light)',
        '--shadow-med': 'inset 0 2px 3px var(--skeu-well-shade), inset 0 0 0 1px var(--skeu-well-rim), 0 1px 0 var(--skeu-light)',
      },
    },
    // Too small for a whole studio: one soft light, a little left of centre.
    'chat-message-bubble': {
      'variant:filled': {
        backgroundImage: 'linear-gradient(90deg, transparent, light-dark(#ffffff70, #ffffff14) 38%, transparent)',
      },
    },
    'status-dot': {
      base: {backgroundImage: 'none', boxShadow: '0 0 0 1.5px light-dark(#2a2b2d, #000), 0 1px 0 2px var(--skeu-light)'},
      'variant:success': led('#4fc26a'),
      'variant:warning': led('#f0ab2e'),
      'variant:error': led('#f0442a'),
      'variant:accent': led('var(--color-accent)'),
    },
  },
});

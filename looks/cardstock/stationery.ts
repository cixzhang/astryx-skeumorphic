/**
 * What Cardstock wants for itself and must not hand to the themes that extend
 * it: quiet inks, and CSS parts that match the drawn ones. The scene leaves
 * dialogs, menus, badges, tokens, tabs and rules to CSS.
 *
 * It steps aside when a reader asks for more contrast, so the theme's own
 * adaptation shows.
 */
const TINTS: Record<string, [light: string, dark: string]> = {
  yellow: ['#f8f4ea', '#4a423a'],
  orange: ['#f7efe7', '#48413b'],
  red: ['#f6ece9', '#493f3c'],
  pink: ['#f7eeeb', '#48403e'],
  purple: ['#f1eff1', '#444042'],
  blue: ['#eef0f1', '#404242'],
  cyan: ['#edf1f0', '#3f4242'],
  teal: ['#ecf0ed', '#404340'],
  green: ['#eff1e9', '#42443c'],
  gray: ['#f1f0ee', '#464544'],
};
/** Inks for the small labels that sit on those tints. */
const INKS: Record<string, [light: string, dark: string]> = {
  yellow: ['#5c4a1f', '#ecdcae'],
  orange: ['#6d4024', '#efcfb2'],
  red: ['#74372d', '#f0c3b7'],
  pink: ['#6f3d3c', '#efc8c0'],
  purple: ['#51445c', '#dccfe0'],
  blue: ['#35505f', '#c0d5de'],
  cyan: ['#2f5257', '#bcd8d8'],
  teal: ['#2f5347', '#bfd9ca'],
  green: ['#46532c', '#d3dcb5'],
};
const list = (group: Record<string, [string, string]>, name: string) =>
  Object.entries(group).map(([hue, [light, dark]]) => `--color-${name}-${hue}: light-dark(${light}, ${dark});`).join('\n    ');

const HERE = '[data-astryx-theme="cardstock"]';

/** Names the filter that presses the large headings into the paper. */
export const PRESS = 'skeu-cardstock-press';
const BY_DAY = `--skeu-press: url(#${PRESS});`;

export const STATIONERY_CSS = `
@media not ((prefers-contrast: more) or (forced-colors: active)) {
  ${HERE}${HERE} {
    ${list(TINTS, 'background')}
    ${list(INKS, 'text')}
    --color-error: light-dark(#9c4438, #e3a192);
    --color-on-error-muted: light-dark(#74372d, #f0c3b7);
    --color-warning-muted: light-dark(#f6ecd2, #57472e);
    --color-on-warning-muted: light-dark(#5c4a1f, #f1deaa);
    --color-background-neutral: light-dark(#efeeeb, #434242);
  }

  /* A press goes down fast and comes back with a little spring in the board. */
  ${HERE} :is(.astryx-button:not([data-variant="ghost"]), .astryx-toggle-button) {
    transition-duration: 240ms;
    transition-timing-function: cubic-bezier(0.3, 1.6, 0.5, 1);
  }
  ${HERE} :is(.astryx-button:not([data-variant="ghost"]), .astryx-toggle-button):active {
    transition-duration: 70ms;
    transition-timing-function: ease-out;
  }

  /* Small labels are flat: printed on the paper, not laid over it. */
  ${HERE} :is(.astryx-badge, .astryx-token) {
    background-image: none;
    border-color: transparent;
    box-shadow: none;
  }
  /* Shade follows an element's own corners, and the disc is cut by its parent. */
  ${HERE} .astryx-avatar-fallback { border-radius: inherit; }
  ${HERE} :is(.astryx-avatar-fallback, .astryx-avatar-group-overflow) {
    background: light-dark(#f7f6f4, #393838) padding-box;
    color: light-dark(#55524f, #e5e4e3);
    box-shadow: inset 0 0 0 0.5px light-dark(#2b292814, #0000004d), inset 1px 2px 2.5px light-dark(#2b29282b, #00000080);
  }
  ${HERE} .astryx-token[data-color="default"], ${HERE} .astryx-token:not([data-color]) {
    background-color: var(--color-background-gray);
  }
  ${HERE} .astryx-status-dot[data-variant="error"] { background-color: var(--color-error); }
  ${HERE} .astryx-status-dot {
    background-image: none;
    box-shadow: inset 0 0.5px 1px #00000033;
  }

  /*
   * The chosen days of a calendar: a slot cut along the week, with a disc of
   * deeper paper at each end. The slot is several boxes in a row, so its edges
   * are bands of colour, which join up, and not shadows, which would not.
   */
  ${HERE} .astryx-calendar-range {
    background: linear-gradient(light-dark(#2b292830, #00000080), light-dark(#2b292812, #00000040) 1.5px, transparent 5px),
      linear-gradient(transparent calc(100% - 1px), light-dark(#ffffff, #ffffff17) 0),
      light-dark(#eeedeb, #1f1e1e);
    transform: scaleX(1.015); /* closes the hair between them on fractional pixels */
  }
  ${HERE} .astryx-calendar-day[data-selected] {
    background-image: none;
    box-shadow: var(--shadow-low);
  }

  /* Steps are slots too, and fill like the other tracks. */
  ${HERE} .astryx-step-bar {
    background-color: light-dark(#f0efed, #1f1e1e);
    box-shadow: inset 0 0 0 0.5px light-dark(#2b292821, #00000066), inset 0.5px 1px 1.5px light-dark(#2b292838, #00000080);
  }

  /* Slips of the page's own paper: only their edges need drawing. By lamplight they catch a little more of it. */
  ${HERE} [data-_skeu-scene] :is(.astryx-chat-message-bubble[data-variant="filled"], .astryx-chat-composer, .astryx-chat-composer > [data-astryx-field-frame]) {
    background: none;
    box-shadow: none;
  }
  ${HERE} [data-_skeu-scene] :is(.astryx-chat-message-bubble[data-variant="filled"], .astryx-chat-composer) {
    background: light-dark(transparent, #ffffff0f);
    box-shadow: inset 0.5px 0.5px 0 light-dark(#ffffff, #ffffff14), var(--shadow-low);
  }
  ${HERE} .astryx-chat-composer:focus-within { box-shadow: var(--shadow-low), 0 0 0 3px color-mix(in oklab, var(--color-accent), transparent 45%); }

  /* A note cut from the same deep paper as the main button. */
  ${HERE} .astryx-toast { background-image: none; box-shadow: var(--shadow-high); }

  /* The window has its own cut edge, so the dashes move in, like a stitched line. */
  ${HERE} .astryx-file-input[data-mode="dropzone"] { position: relative; border-color: transparent; }
  ${HERE} .astryx-file-input[data-mode="dropzone"]::after {
    content: "";
    position: absolute;
    inset: 6px;
    border: 1px dashed light-dark(#a5a29f, #6b6968);
    border-radius: calc(var(--radius-element) - 6px);
    pointer-events: none;
  }

  /* Code is written on an index card: a hole, a head line, and a rule under each
     line of code, which runs on past the words however far they scroll. */
  ${HERE} .astryx-code-block {
    --card-rule: light-dark(#5a6b7a24, #c5d2dd1c);
    background-color: var(--color-background-card);
    border-color: transparent;
    border-radius: 6px;
    box-shadow: 0 0 0 0.5px light-dark(#3a383626, #ffffff1f), 0 1px 1px light-dark(#3a38361f, #00000066), 0 2px 5px light-dark(#3a383614, #0000004d);
  }
  ${HERE} .astryx-code-block-header {
    padding-inline-start: 38px;
    background:
      radial-gradient(circle at 50% calc(50% + 0.6px), transparent 5.6px, light-dark(#ffffff, #ffffff2e) 6px, transparent 6.6px) 12px 50% / 16px 16px no-repeat,
      radial-gradient(circle at 50% 50%, transparent 5.4px, var(--color-background-card) 6px) 12px 50% / 16px 16px no-repeat,
      radial-gradient(circle at 56% 64%, light-dark(#eceae6, #282828) 3px, light-dark(#c4c1bc, #0d0d0d) 8px) 12px 50% / 16px 16px no-repeat,
      linear-gradient(light-dark(#b0776d66, #d3a09259), light-dark(#b0776d66, #d3a09259)) 0 100% / 100% 1px no-repeat;
  }
  ${HERE} .astryx-code-block [data-line] {
    border-image: linear-gradient(transparent calc(100% - 1px), var(--card-rule) 0) fill 0 / 0 / 0 100vw;
  }

  /* A message is a strip of tape under its field, as long as its words. */
  ${HERE} .astryx-field-status {
    width: fit-content;
    max-width: 100%;
    margin-block-start: 2px;
    padding: 5px 14px;
    border-radius: 2px;
    box-shadow: var(--shadow-low);
  }
  ${['error', 'warning', 'success'].map(type => `${HERE} .astryx-field-status[data-type="${type}"] { background-color: var(--color-${type}-muted); color: var(--color-on-${type}-muted); }`).join('\n  ')}

  /* A rule is a crease: a soft valley with a lit far side. */
  ${HERE} .astryx-divider[data-orientation="horizontal"] {
    box-shadow: 0 1px 0 light-dark(#ffffff, #ffffff0a);
  }

  /* A sheet lifted off the page has no line round it either. */
  ${HERE} .astryx-dialog::backdrop { background: light-dark(#4d4b4838, #0c0b0b99); }
}
@media (prefers-reduced-motion: reduce) {
  ${HERE} :is(.astryx-button, .astryx-toggle-button) { transition-duration: 1ms !important; }
}

/*
 * Headings pressed into the paper. By day the letters are a mid grey, like
 * paper in shade; a filter gathers shade under their upper left edges and
 * catches light on the lower right lip. In the dark a filter softens pale
 * letters, so there they are plain text between two hard lines: shade above,
 * light below. The nearest theme or media surface decides which.
 */
@media screen and (not ((prefers-contrast: more) or (forced-colors: active))) {
  ${HERE}, [data-astryx-media="dark"] { --skeu-press: none; }
  ${HERE}[data-theme="light"], [data-astryx-media="light"] { ${BY_DAY} }
  @media (prefers-color-scheme: light) {
    ${HERE}:not([data-theme]) { ${BY_DAY} }
  }
  ${HERE} .astryx-heading:is([data-level="1"], [data-level="2"], [data-level="3"]) {
    font-weight: 700;
    filter: var(--skeu-press);
    text-shadow: 0 -1px 0 light-dark(transparent, #000000), 0 1px 0 light-dark(transparent, #ffffff33);
  }
  /* The heading face sets a space as wide as a digit when digits are to be of one width. */
  ${HERE} .astryx-heading { font-variant-numeric: normal; }
  ${HERE} .astryx-heading:is([data-level="1"], [data-level="2"]) { color: light-dark(#84817d, #e2e1e0); }
  ${HERE} .astryx-heading[data-level="3"] { color: light-dark(#6c6a67, #e2e1e0); }
}
`;

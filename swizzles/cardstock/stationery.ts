/**
 * What Cardstock wants for itself and must not hand to the themes that extend
 * it: quiet inks, and CSS parts that match the drawn ones. The scene leaves
 * dialogs, menus, badges, tokens, tabs and rules to CSS.
 *
 * It steps aside when a reader asks for more contrast, so the theme's own
 * adaptation shows.
 */
const TINTS: Record<string, [light: string, dark: string]> = {
  yellow: ['#f9f3e4', '#493c2c'],
  orange: ['#f8ebdf', '#47392e'],
  red: ['#f6e6e1', '#48352f'],
  pink: ['#f7e9e5', '#473733'],
  purple: ['#eeeaf0', '#3d383d'],
  blue: ['#e8edf0', '#363b3d'],
  cyan: ['#e6eeee', '#343c3c'],
  teal: ['#e5ede8', '#363d37'],
  green: ['#eaeee1', '#3b3e30'],
  gray: ['#f0ede8', '#3f3a35'],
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
const LOW = `
      0 0 3px light-dark(#4a35200f, #00000033),
      0.5px 1px 1.5px light-dark(#4a352024, #00000066),
      1px 3px 6px light-dark(#4a352014, #0000004d)`;

export const STATIONERY_CSS = `
@media not ((prefers-contrast: more) or (forced-colors: active)) {
  ${HERE}${HERE} {
    ${list(TINTS, 'background')}
    ${list(INKS, 'text')}
    --color-error: light-dark(#9c4438, #e3a192);
    --color-on-error-muted: light-dark(#74372d, #f0c3b7);
    --color-warning-muted: light-dark(#f6ecd2, #57472e);
    --color-on-warning-muted: light-dark(#5c4a1f, #f1deaa);
    --color-background-neutral: light-dark(#f0ece6, #4a443d);
    --shadow-low: ${LOW};
    --shadow-med:
      0 1px 2px light-dark(#4a35201f, #00000059),
      2px 6px 14px light-dark(#4a35201f, #00000059),
      5px 14px 34px light-dark(#4a35201a, #0000004d);
    --shadow-high:
      1px 2px 4px light-dark(#4a35201f, #00000059),
      6px 18px 40px light-dark(#4a352026, #00000073),
      12px 40px 90px light-dark(#4a352029, #00000073);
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
  ${HERE} .astryx-avatar-fallback {
    background-color: light-dark(#f6f3ee, #41372f);
    color: light-dark(#574d44, #ece4d9);
    box-shadow: inset 0 0 0 0.5px light-dark(#4a35201f, #00000059), inset 1px 2px 2.5px light-dark(#4a352038, #00000080);
  }
  ${HERE} .astryx-token[data-color="default"], ${HERE} .astryx-token:not([data-color]) {
    background-color: var(--color-background-gray);
  }
  ${HERE} .astryx-status-dot[data-variant="error"] { background-color: var(--color-error); }
  ${HERE} .astryx-status-dot {
    background-image: none;
    box-shadow: inset 0 0.5px 1px #00000033;
  }

  /* Where the scene cuts the edge of the sheet round a tab, CSS keeps clear. */
  ${HERE} .astryx-tab-list[data-skeu-cut] { background-image: none; }
  ${HERE} [data-skeu-cut] .astryx-tab[data-selected] {
    background: none;
    box-shadow: none;
  }
  ${HERE} [data-skeu-cut] .astryx-tab-indicator { display: none; }

  /*
   * The two largest headings are pressed into the paper. The ink is clipped to
   * the letters and a paler ink lies over it, slightly low, so shade gathers
   * under their upper edges and the lower ones catch the light. The words are
   * ordinary text, and their \`color\` stays the ink they read as.
   */
  @supports (background-clip: text) {
    ${HERE} .astryx-heading:is([data-level="1"], [data-level="2"]) {
      background: light-dark(#2b221a, #c4b8a7) text;
      -webkit-text-fill-color: transparent;
      text-shadow: 0.3px 1px 0.5px light-dark(#fffaf247, #fff6e666);
    }
    ${HERE} .astryx-heading::selection { -webkit-text-fill-color: currentColor; text-shadow: none; }
  }

  /* A rule is a crease: a soft valley with a lit far side. */
  ${HERE} .astryx-divider[data-orientation="horizontal"] {
    box-shadow: 0 1px 0 light-dark(#ffffff, #ffffff0a);
  }

  /* A sheet lifted off the page has no line round it either. */
  ${HERE} .astryx-dialog { border-color: transparent; box-shadow: var(--shadow-high); }
  ${HERE} .astryx-dialog::backdrop { background: light-dark(#6a5d4e40, #0f0c0a99); }
}
@media (prefers-reduced-motion: reduce) {
  ${HERE} :is(.astryx-button, .astryx-toggle-button) { transition-duration: 1ms !important; }
}
`;

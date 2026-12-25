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
  gray: ['#efeeeb', '#3e3c39'],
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
      0 0 1px light-dark(#2b292814, #00000040),
      0.5px 1px 1.3px light-dark(#2b29282e, #00000073),
      0.7px 1.5px 3px light-dark(#2b292814, #0000004d)`;

/** Names the filter that presses the large headings into the paper. */
export const PRESS = 'skeu-cardstock-press';

export const STATIONERY_CSS = `
@media not ((prefers-contrast: more) or (forced-colors: active)) {
  ${HERE}${HERE} {
    ${list(TINTS, 'background')}
    ${list(INKS, 'text')}
    --color-error: light-dark(#9c4438, #e3a192);
    --color-on-error-muted: light-dark(#74372d, #f0c3b7);
    --color-warning-muted: light-dark(#f6ecd2, #57472e);
    --color-on-warning-muted: light-dark(#5c4a1f, #f1deaa);
    --color-background-neutral: light-dark(#efeeeb, #45433f);
    --shadow-low: ${LOW};
    --shadow-med:
      0 0 1px light-dark(#2b292824, #00000059),
      0.7px 1.5px 2px light-dark(#2b292833, #00000073),
      1px 3px 7px light-dark(#2b292817, #0000004d);
    --shadow-high:
      0 0 1px light-dark(#2b292829, #00000066),
      1px 2px 3px light-dark(#2b292833, #00000080),
      2px 6px 16px light-dark(#2b29281f, #00000066);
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
    background-color: light-dark(#f7f6f4, #3b3936);
    color: light-dark(#55524f, #e6e3df);
    box-shadow: inset 0 0 0 0.5px light-dark(#2b29281f, #00000059), inset 1px 2px 2.5px light-dark(#2b292838, #00000080);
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

  /* A short page still fills the window, so its light does not stop half way. */
  ${HERE} .astryx-app-shell:has(> .astryx-layout[data-height="auto"]) { min-height: 100vh; }
  ${HERE} .astryx-app-shell > .astryx-layout[data-height="auto"] { display: grid; grid-template-columns: minmax(0, 1fr); flex: 1 0 auto; }
  ${HERE} .astryx-app-shell > .astryx-layout[data-height="auto"] .astryx-layout-content:has(> [data-skeu-scene]) { display: grid; grid-template-columns: minmax(0, 1fr); }

  /* A rule is a crease: a soft valley with a lit far side. */
  ${HERE} .astryx-divider[data-orientation="horizontal"] {
    box-shadow: 0 1px 0 light-dark(#ffffff, #ffffff0a);
  }

  /* A sheet lifted off the page has no line round it either. */
  ${HERE} .astryx-dialog { border-color: transparent; box-shadow: var(--shadow-high); }
  ${HERE} .astryx-dialog::backdrop { background: light-dark(#4d4b4838, #0c0b0b99); }
}
@media (prefers-reduced-motion: reduce) {
  ${HERE} :is(.astryx-button, .astryx-toggle-button) { transition-duration: 1ms !important; }
}

/*
 * Headings pressed into the paper. The letters are ordinary text in a mid grey,
 * like paper in shade; the filter gathers shade under their upper left edges
 * and catches light on the lower right lip. Without the filter they stay solid.
 */
@media screen and (not ((prefers-contrast: more) or (forced-colors: active))) {
  ${HERE} .astryx-heading:is([data-level="1"], [data-level="2"], [data-level="3"]) {
    font-weight: 700;
    filter: url(#${PRESS});
  }
  ${HERE} .astryx-heading:is([data-level="1"], [data-level="2"]) { color: light-dark(#84817d, #bdbab5); }
  ${HERE} .astryx-heading[data-level="3"] { color: light-dark(#6c6a67, #c6c3be); }
}
.${PRESS}-shade { flood-color: light-dark(#1d1b1ac7, #000000e6); }
.${PRESS}-lip { flood-color: light-dark(#ffffff, #fff8ec52); }
.${PRESS}-crease { flood-color: light-dark(#2b29282b, #0000004d); }
`;

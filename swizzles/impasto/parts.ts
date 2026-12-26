import type {Part} from 'astryx-skeuomorphic/scene';

/** Everything on the page is paint, so the small parts are drawn too. */
export const EXTRA_PARTS: readonly Part[] = [
  ['.astryx-badge', 'badge', 'sheet'],
  ['.astryx-token', 'token', 'sheet'],
  ['.astryx-status-dot', 'status-dot', 'sheet'],
  ['.astryx-avatar-fallback', 'avatar', 'sheet'],
  ['.astryx-avatar-group-overflow', 'avatar', 'sheet'],
  ['.astryx-divider[data-orientation="horizontal"]', 'divider', 'sheet'],
  ['.astryx-tab-list:not([data-orientation="vertical"])', 'tab-list', 'sheet'],
  ['.astryx-tab-indicator[data-selected]', 'tab-indicator', 'sheet'],
  ['.astryx-calendar-range', 'calendar-range', 'sheet'],
  ['.astryx-calendar-day[data-selected]', 'calendar-day', 'key'],
  ['.astryx-chat-message-bubble[data-variant="filled"]', 'chat-message-bubble', 'sheet'],
  ['.astryx-chat-composer > [data-astryx-field-frame]', 'chat-composer', 'well'],
  ['.astryx-stepper[data-orientation="horizontal"] .astryx-step-bar', 'step-bar', 'well'],
];

/** What only makes sense once the canvas is painting. */
export const SCENE_CSS = `
/* The scene draws how full a step is; it reads that from this hidden box. */
.astryx-step-bar[data-skeu-lit]::before { visibility: hidden !important; }
/* The edge is scraped and wavers, so the dashes move in from it. */
.astryx-file-input[data-mode="dropzone"][data-skeu-lit] { position: relative; border-color: transparent !important; }
.astryx-file-input[data-mode="dropzone"][data-skeu-lit]::after {
  content: "";
  position: absolute;
  inset: 6px;
  border: 1px dashed var(--color-icon-secondary);
  border-radius: calc(var(--radius-element) - 6px);
  opacity: 0.35;
  pointer-events: none;
}
/* The canvas changes mode in one step, so tabs do too. */
[data-skeu-scene] :is(.astryx-tab, .astryx-tab *) { transition-duration: 0s !important; }
.astryx-divider[data-skeu-lit] > div { background: none !important; }
[data-astryx-theme="impasto"] .astryx-dialog::backdrop { background: light-dark(#3a30504d, #050b0da6); }
/* A short page still fills the window, so its light does not stop half way. */
[data-astryx-theme="impasto"] .astryx-app-shell:has(> .astryx-layout[data-height="auto"]) { min-height: 100vh; }
[data-astryx-theme="impasto"] .astryx-app-shell > .astryx-layout[data-height="auto"] { display: grid; grid-template-columns: minmax(0, 1fr); flex: 1 0 auto; }
[data-astryx-theme="impasto"] .astryx-app-shell > .astryx-layout[data-height="auto"] .astryx-layout-content:has(> [data-skeu-scene]) { display: grid; grid-template-columns: minmax(0, 1fr); }
`;

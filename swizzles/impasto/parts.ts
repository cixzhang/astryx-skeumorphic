import type {Part} from 'astryx-skeumorphic/scene';

/** Everything on the page is paint, so the small parts are drawn too. */
export const EXTRA_PARTS: readonly Part[] = [
  ['.astryx-badge', 'badge', 'sheet'],
  ['.astryx-token', 'token', 'sheet'],
  ['.astryx-status-dot', 'status-dot', 'sheet'],
  ['.astryx-avatar-fallback', 'avatar', 'sheet'],
  ['.astryx-avatar-group-overflow', 'avatar', 'sheet'],
  ['.astryx-divider[data-orientation="horizontal"]', 'divider', 'sheet'],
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
.astryx-divider[data-skeu-lit] > div { background: none !important; }
/* A short page still fills the window, so its light does not stop half way. */
[data-astryx-theme="impasto"] .astryx-app-shell:has(> .astryx-layout[data-height="auto"]) { min-height: 100vh; }
[data-astryx-theme="impasto"] .astryx-app-shell > .astryx-layout[data-height="auto"] { display: grid; grid-template-columns: minmax(0, 1fr); flex: 1 0 auto; }
[data-astryx-theme="impasto"] .astryx-app-shell > .astryx-layout[data-height="auto"] .astryx-layout-content:has(> [data-skeu-scene]) { display: grid; grid-template-columns: minmax(0, 1fr); }
`;

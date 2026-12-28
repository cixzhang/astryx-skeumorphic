import {createElement as h} from 'react';
import {FRAMES, SECONDS, STILL, film} from './film.js';

const LOADING = '.astryx-button:has(.skeu-dough)';
const PLAIN = ':not([data-variant="ghost"], [data-variant="destructive"])';
/** Its words are faint on dough, and brown with it. */
const words = (ink, light) => `color: color-mix(in srgb, var(--skeu-ink, #34190a) ${ink}, transparent); text-shadow: 0 1px 0 light-dark(rgb(255 241 207 / ${light}), rgb(255 220 160 / ${light * 0.5}));`;

const CSS = `
.skeu-dough {
  display: block; width: 100%; height: 100%;
  background: url("${film}") 0 0 / auto 100% no-repeat;
  background-position: calc(100% * ${STILL} / ${FRAMES - 1}) 0;
  animation: skeu-dough ${SECONDS}s steps(${FRAMES}, jump-none) infinite;
}
@keyframes skeu-dough { from { background-position: 0 0; } to { background-position: 100% 0; } }

/* A button is dough itself, so it needs no other. This one only keeps the time. */
.astryx-button:not([data-variant="ghost"]) > :has(> .astryx-spinner .skeu-dough) { opacity: 0 !important; }
.astryx-button[data-variant="destructive"] { --skeu-ink: var(--color-on-error); }
${LOADING}:not([data-variant="ghost"]) > [aria-hidden="true"]:not(:has(.skeu-dough)) {
  ${words('62%', 0)}
  animation: skeu-words ${SECONDS}s linear infinite !important;
}
@keyframes skeu-words { 0%, 42%, 100% { ${words('62%', 0)} } 78%, 92% { ${words('100%', 0.55)} } }

/* With no scene to draw it, the button's own colour does the baking. */
${LOADING}${PLAIN}:not([data-_skeu-lit]) { animation: skeu-bake ${SECONDS}s linear infinite; }
@keyframes skeu-bake { 0%, 42%, 100% { background-color: var(--skeu-dough); } 78%, 92% { background-color: var(--skeu-face); } }

@media (prefers-reduced-motion: reduce) {
  .skeu-dough, ${LOADING}, ${LOADING} > * { animation: none !important; }
  ${LOADING}${PLAIN}:not([data-_skeu-lit]) { background-color: var(--skeu-dough); }
  ${LOADING}:not([data-variant="ghost"]) > [aria-hidden="true"]:not(:has(.skeu-dough)) { color: color-mix(in srgb, var(--skeu-ink, #34190a) 62%, transparent) !important; }
}
@media (forced-colors: active) { .skeu-dough { forced-color-adjust: none; } }
`;

/** While something loads: dough that rises, bakes, and makes way for the next. */
function Dough({state: _state, size: _size, isDisabled: _isDisabled, children: _children, xstyle: _xstyle, className, ...rest}) {
  return h('span', {...rest, className: ['skeu-dough', className].filter(Boolean).join(' '), 'aria-hidden': true},
    // A theme has no place for keyframes. React keeps one copy of this.
    h('style', {href: 'skeu-dough', precedence: 'default'}, CSS));
}

export const bakeryIndicators = {spinner: Dough};

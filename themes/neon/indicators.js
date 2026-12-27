import {createElement as h} from 'react';
import {FRAMES, SECONDS, STILL, film} from './film.js';

const CSS = `
.skeu-spin-neon {
  display: block; width: 100%; height: 100%;
  background: url("${film}") calc(100% * ${STILL} / ${FRAMES - 1}) 0 / auto 100% no-repeat;
  animation: skeu-spin-neon ${SECONDS}s steps(${FRAMES}, jump-none) infinite;
}
@keyframes skeu-spin-neon { from { background-position: 0 0; } to { background-position: 100% 0; } }
@media (prefers-reduced-motion: reduce) { .skeu-spin-neon { animation: none; } }
@media (forced-colors: active) { .skeu-spin-neon, .skeu-spin-neon::before, .skeu-spin-neon::after { forced-color-adjust: none; } }
`;

/** Three cells light one by one, and agree. */
function Cells({state: _state, size: _size, isDisabled: _isDisabled, children: _children, xstyle: _xstyle, className, ...rest}) {
  return h('span', {...rest, className: ['skeu-spin-neon', className].filter(Boolean).join(' '), 'aria-hidden': true},
    // A theme has no place for keyframes. React keeps one copy of this.
    h('style', {href: 'skeu-spin-neon', precedence: 'default'}, CSS));
}

export const neonIndicators = {spinner: Cells};

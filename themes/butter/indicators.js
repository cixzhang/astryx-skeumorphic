import {createElement as h} from 'react';
import {FRAMES, SECONDS, STILL, film} from './film.js';

const CSS = `
.skeu-spin-butter {
  display: block; width: 100%; height: 100%;
  background: url("${film}") calc(100% * ${STILL} / ${FRAMES - 1}) 0 / auto 100% no-repeat;
  animation: skeu-spin-butter ${SECONDS}s steps(${FRAMES}, jump-none) infinite;
}
@keyframes skeu-spin-butter { from { background-position: 0 0; } to { background-position: 100% 0; } }
@media (prefers-reduced-motion: reduce) { .skeu-spin-butter { animation: none; } }
@media (forced-colors: active) { .skeu-spin-butter, .skeu-spin-butter::before, .skeu-spin-butter::after { forced-color-adjust: none; } }
`;

/** A pat of butter that melts away, and the next. */
function Pat({state: _state, size: _size, isDisabled: _isDisabled, children: _children, xstyle: _xstyle, className, ...rest}) {
  return h('span', {...rest, className: ['skeu-spin-butter', className].filter(Boolean).join(' '), 'aria-hidden': true},
    // A theme has no place for keyframes. React keeps one copy of this.
    h('style', {href: 'skeu-spin-butter', precedence: 'default'}, CSS));
}

export const butterIndicators = {spinner: Pat};

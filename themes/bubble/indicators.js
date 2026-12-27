import {createElement as h} from 'react';
import {FRAMES, SECONDS, STILL, film} from './film.js';

const CSS = `
.skeu-spin-bubble {
  display: block; width: 100%; height: 100%;
  background: url("${film}") calc(100% * ${STILL} / ${FRAMES - 1}) 0 / auto 100% no-repeat;
  animation: skeu-spin-bubble ${SECONDS}s steps(${FRAMES}, jump-none) infinite;
}
@keyframes skeu-spin-bubble { from { background-position: 0 0; } to { background-position: 100% 0; } }
@media (prefers-reduced-motion: reduce) { .skeu-spin-bubble { animation: none; } }
@media (forced-colors: active) { .skeu-spin-bubble, .skeu-spin-bubble::before, .skeu-spin-bubble::after { forced-color-adjust: none; } }
`;

/** A bubble that grows until it pops. */
function Bubble({state: _state, size: _size, isDisabled: _isDisabled, children: _children, xstyle: _xstyle, className, ...rest}) {
  return h('span', {...rest, className: ['skeu-spin-bubble', className].filter(Boolean).join(' '), 'aria-hidden': true},
    // A theme has no place for keyframes. React keeps one copy of this.
    h('style', {href: 'skeu-spin-bubble', precedence: 'default'}, CSS));
}

export const bubbleIndicators = {spinner: Bubble};

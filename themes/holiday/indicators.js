import {createElement as h} from 'react';
import {FRAMES, SECONDS, film, gold} from './film.js';

const CSS = `
.skeu-spin-holiday { display: grid; width: 100%; height: 100%; }
.skeu-spin-holiday::before, .skeu-spin-holiday::after { content: ''; grid-area: 1 / 1; animation: ${SECONDS}s steps(${FRAMES}, jump-none) infinite; }
/* The foil lies behind, cut to where the bauble is gold. The scene moves its light. */
.skeu-spin-holiday::before {
  background: var(--skeu-gilt) var(--skeu-foil-at, 0px) 0 / 760px 100% repeat-x;
  mask: url("${gold}") 0 0 / auto 100% no-repeat;
  animation-name: skeu-spin-holiday-gold;
}
.skeu-spin-holiday::after { background: url("${film}") 0 0 / auto 100% no-repeat; animation-name: skeu-spin-holiday; }
@keyframes skeu-spin-holiday { from { background-position: 0 0; } to { background-position: 100% 0; } }
@keyframes skeu-spin-holiday-gold { from { mask-position: 0 0; } to { mask-position: 100% 0; } }
@media (prefers-reduced-motion: reduce) { .skeu-spin-holiday::before, .skeu-spin-holiday::after { animation: none; } }
@media (forced-colors: active) { .skeu-spin-holiday, .skeu-spin-holiday::before, .skeu-spin-holiday::after { forced-color-adjust: none; } }
`;

/** A bauble that turns and swings. Its gold is the page’s own foil, seen through the film. */
function Bauble({state: _state, size: _size, isDisabled: _isDisabled, children: _children, xstyle: _xstyle, className, ...rest}) {
  return h('span', {...rest, className: ['skeu-spin-holiday', className].filter(Boolean).join(' '), 'aria-hidden': true},
    // A theme has no place for keyframes. React keeps one copy of this.
    h('style', {href: 'skeu-spin-holiday', precedence: 'default'}, CSS));
}

export const holidayIndicators = {spinner: Bauble};

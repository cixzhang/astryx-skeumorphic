import {createElement as h} from 'react';
import {FRAMES, SECONDS, STILL, dark, film} from './film.js';

const CSS = `
/* One film for each mode. Which one shows follows light-dark(), like every colour here. */
.skeu-spin-pottery { display: grid; width: 100%; height: 100%; }
.skeu-spin-pottery::before, .skeu-spin-pottery::after {
  content: ''; grid-area: 1 / 1;
  background: url("${film}") calc(100% * ${STILL} / ${FRAMES - 1}) 0 / auto 100% no-repeat;
  mask: linear-gradient(light-dark(#000, #0000) 0 0);
  animation: skeu-spin-pottery ${SECONDS}s steps(${FRAMES}, jump-none) infinite;
}
.skeu-spin-pottery::after { background-image: url("${dark}"); mask: linear-gradient(light-dark(#0000, #000) 0 0); }
@keyframes skeu-spin-pottery { from { background-position: 0 0; } to { background-position: 100% 0; } }
@media (prefers-reduced-motion: reduce) { .skeu-spin-pottery::before, .skeu-spin-pottery::after { animation: none; } }
@media (forced-colors: active) { .skeu-spin-pottery, .skeu-spin-pottery::before, .skeu-spin-pottery::after { forced-color-adjust: none; } }
`;

/** A small plate pierced like the cards: cobalt goes round it by day, lamplight after dark. */
function Plate({state: _state, size: _size, isDisabled: _isDisabled, children: _children, xstyle: _xstyle, className, ...rest}) {
  return h('span', {...rest, className: ['skeu-spin-pottery', className].filter(Boolean).join(' '), 'aria-hidden': true},
    // A theme has no place for keyframes. React keeps one copy of this.
    h('style', {href: 'skeu-spin-pottery', precedence: 'default'}, CSS));
}

export const potteryIndicators = {spinner: Plate};

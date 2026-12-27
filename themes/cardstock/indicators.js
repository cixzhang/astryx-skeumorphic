import {createElement as h} from 'react';
import {FRAMES, SECONDS, STILL, dark, film} from './film.js';

const CSS = `
/* One film for each mode. Which one shows follows light-dark(), like every colour here. */
.skeu-spin-cardstock { display: grid; width: 100%; height: 100%; }
.skeu-spin-cardstock::before, .skeu-spin-cardstock::after {
  content: ''; grid-area: 1 / 1;
  background: url("${film}") calc(100% * ${STILL} / ${FRAMES - 1}) 0 / auto 100% no-repeat;
  mask: linear-gradient(light-dark(#000, #0000) 0 0);
  animation: skeu-spin-cardstock ${SECONDS}s steps(${FRAMES}, jump-none) infinite;
}
.skeu-spin-cardstock::after { background-image: url("${dark}"); mask: linear-gradient(light-dark(#0000, #000) 0 0); }
@keyframes skeu-spin-cardstock { from { background-position: 0 0; } to { background-position: 100% 0; } }
@media (prefers-reduced-motion: reduce) { .skeu-spin-cardstock::before, .skeu-spin-cardstock::after { animation: none; } }
@media (forced-colors: active) { .skeu-spin-cardstock, .skeu-spin-cardstock::before, .skeu-spin-cardstock::after { forced-color-adjust: none; } }
`;

/** A pinwheel of folded paper, in the colours of the coloured cards. */
function Pinwheel({state: _state, size: _size, isDisabled: _isDisabled, children: _children, xstyle: _xstyle, className, ...rest}) {
  return h('span', {...rest, className: ['skeu-spin-cardstock', className].filter(Boolean).join(' '), 'aria-hidden': true},
    // A theme has no place for keyframes. React keeps one copy of this.
    h('style', {href: 'skeu-spin-cardstock', precedence: 'default'}, CSS));
}

export const cardstockIndicators = {spinner: Pinwheel};

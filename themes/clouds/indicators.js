import {createElement as h} from 'react';
import {FRAMES, SECONDS, STILL, dark, film} from './film.js';

const CSS = `
/* One film for each mode. Which one shows follows light-dark(), like every colour here. */
.skeu-spin-clouds { display: grid; width: 100%; height: 100%; }
.skeu-spin-clouds::before, .skeu-spin-clouds::after {
  content: ''; grid-area: 1 / 1;
  background: url("${film}") calc(100% * ${STILL} / ${FRAMES - 1}) 0 / auto 100% no-repeat;
  mask: linear-gradient(light-dark(#000, #0000) 0 0);
  animation: skeu-spin-clouds ${SECONDS}s steps(${FRAMES}, jump-none) infinite;
}
.skeu-spin-clouds::after { background-image: url("${dark}"); mask: linear-gradient(light-dark(#0000, #000) 0 0); }
@keyframes skeu-spin-clouds { from { background-position: 0 0; } to { background-position: 100% 0; } }
@media (prefers-reduced-motion: reduce) { .skeu-spin-clouds::before, .skeu-spin-clouds::after { animation: none; } }
@media (forced-colors: active) { .skeu-spin-clouds, .skeu-spin-clouds::before, .skeu-spin-clouds::after { forced-color-adjust: none; } }
`;

/** The sun goes over a small cloud and slips behind it. By night it is the moon. */
function Weather({state: _state, size: _size, isDisabled: _isDisabled, children: _children, xstyle: _xstyle, className, ...rest}) {
  return h('span', {...rest, className: ['skeu-spin-clouds', className].filter(Boolean).join(' '), 'aria-hidden': true},
    // A theme has no place for keyframes. React keeps one copy of this.
    h('style', {href: 'skeu-spin-clouds', precedence: 'default'}, CSS));
}

export const cloudsIndicators = {spinner: Weather};

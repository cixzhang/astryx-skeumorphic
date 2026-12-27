import {createElement as h, useId} from 'react';

/** Bites, going round from the upper right, and then the middle: angle, and how far out. */
const BITES = [[-48, 12.5], [4, 12.5], [56, 12.5], [108, 12.5], [160, 12.5], [212, 12.5], [262, 12.5], [0, 0]];
const CHIPS = [[11.2, 11.4, 2.3], [21.4, 9.4, 1.8], [25.6, 17.4, 2.4], [16.6, 19, 2.1], [9, 22, 1.8], [20.4, 27, 2.2]];
const CRUMBS = [[27.6, 8.2, 0.9], [30, 24.6, 0.7], [12.6, 29.4, 0.9], [5.6, 14, 0.7]];
/** Seconds for one cookie, and when in it the first and last bites fall. */
const EACH = 3.6;
const FIRST = 0.12;
const LAST = 0.8;

/** A mouthful, with the marks of teeth along its inner side. */
const bite = ([angle, out], i) => {
  const at = turn => [18 + Math.cos(turn) * out, 18 + Math.sin(turn) * out];
  const turn = angle * Math.PI / 180;
  const [x, y] = at(turn);
  const teeth = out ? [-0.95, -0.32, 0.32, 0.95].map(by => [x - Math.cos(turn + by) * 6.2, y - Math.sin(turn + by) * 6.2, 2.5]) : [];
  return h('g', {key: i, className: 'skeu-cookie-bite', style: {animationName: `skeu-cookie-bite-${i}`}},
    [[x, y, out ? 7.4 : 9], ...teeth].map(([cx, cy, r], key) => h('circle', {key, cx, cy, r})));
};
const percent = at => `${(at * 100).toFixed(1)}%`;
const biteAt = i => FIRST + (LAST - FIRST) * i / (BITES.length - 1);

/**
 * Colours are the ones a Spinner has for its shade. On a button or a picture it
 * is one ink, like the ring it stands in for, with holes for its chips.
 */
const CSS = `
.skeu-cookie { display: block; width: 100%; height: 100%; overflow: visible; --edge: color-mix(in srgb, var(--spinner-color) 68%, #4a2208); }
.skeu-cookie-plate { fill: none; stroke: var(--spinner-track-color); stroke-width: 1.4; }
.skeu-cookie-crumbs { fill: var(--spinner-color); }
.skeu-cookie-whole { transform-origin: 50% 50%; animation: skeu-cookie-fresh ${EACH}s ease-out infinite; }
.skeu-cookie-crust { fill: var(--edge); }
.skeu-cookie-top { fill: var(--spinner-color); }
.skeu-cookie-shine { fill: none; stroke: #fff2d6; stroke-width: 1.5; stroke-linecap: round; opacity: 0.45; }
.skeu-cookie-chips { fill: #45200c; }
.skeu-cookie-holes { display: none; }
.skeu-cookie-bite { opacity: 0; animation: ${EACH}s step-end infinite; }
${BITES.map((_, i) => `@keyframes skeu-cookie-bite-${i} { 0% { opacity: 0; } ${percent(biteAt(i))} { opacity: 1; } 90% { opacity: 0; } }`).join('\n')}
@keyframes skeu-cookie-fresh {
  0%, 88% { opacity: 1; transform: none; }
  ${BITES.map((_, i) => `${percent(biteAt(i) - 0.012)} { transform: none; } ${percent(biteAt(i))} { transform: scale(0.95) rotate(${i % 2 ? 3 : -3}deg); } ${percent(biteAt(i) + 0.04)} { transform: none; }`).join('\n  ')}
  88.1%, 90% { opacity: 0; transform: scale(0.5); }
  97% { opacity: 1; transform: scale(1.06); }
  100% { opacity: 1; transform: none; }
}

.astryx-spinner:is([data-size="sm"], [data-size="md"]) .skeu-cookie-shine { display: none; }
.astryx-spinner:is([data-shade="inherit"], [data-shade="onMedia"]) :is(.skeu-cookie-crust, .skeu-cookie-chips, .skeu-cookie-shine) { display: none; }
.astryx-spinner:is([data-shade="inherit"], [data-shade="onMedia"]) .skeu-cookie-holes { display: inline; }
.astryx-spinner:is([data-shade="inherit"], [data-shade="onMedia"]) .skeu-cookie-top { r: 15.5px; }
.astryx-spinner:is([data-shade="inherit"], [data-shade="onMedia"]) .skeu-cookie-plate { opacity: 0.35; }

/* One bite taken, and it only comes and goes. */
@media (prefers-reduced-motion: reduce) {
  .skeu-cookie-bite { animation: none; }
  .skeu-cookie-bite:first-of-type { opacity: 1; }
  .skeu-cookie-whole { animation: skeu-cookie-wait 3s ease-in-out infinite; }
}
@keyframes skeu-cookie-wait { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
@media (forced-colors: active) {
  .skeu-cookie-top { fill: CanvasText; }
  .skeu-cookie-plate { stroke: GrayText; }
}
`;

const dots = list => list.map(([cx, cy, r]) => h('circle', {key: cx, cx, cy, r}));

/** While something loads: a cookie, eaten bite by bite, and then the next one. */
function Cookie({state: _state, size: _size, isDisabled: _isDisabled, children: _children, xstyle: _xstyle, className, style, ...rest}) {
  const mask = `skeu-cookie-${useId().replace(/\W/g, '')}`;
  // The xstyle only says to fill the Spinner's box, which this does without StyleX.
  return h('span', {...rest, className, style: {display: 'block', width: '100%', height: '100%', ...style}, 'aria-hidden': true},
    // A theme has no place for keyframes. React keeps one copy of this.
    h('style', {href: 'skeu-cookie', precedence: 'default'}, CSS),
    h('svg', {className: 'skeu-cookie', viewBox: '0 0 36 36'},
      h('mask', {id: mask, maskUnits: 'userSpaceOnUse', x: -4, y: -4, width: 44, height: 44},
        h('rect', {x: -4, y: -4, width: 44, height: 44, fill: '#fff'}),
        h('g', {className: 'skeu-cookie-holes'}, dots(CHIPS)),
        BITES.map(bite)),
      h('circle', {className: 'skeu-cookie-plate', cx: 18, cy: 18, r: 16}),
      h('g', {className: 'skeu-cookie-crumbs'}, dots(CRUMBS)),
      h('g', {className: 'skeu-cookie-whole'},
        h('g', {mask: `url(#${mask})`},
          h('circle', {className: 'skeu-cookie-crust', cx: 18, cy: 18, r: 16.4}),
          h('circle', {className: 'skeu-cookie-top', cx: 18, cy: 17.6, r: 14.9}),
          h('path', {className: 'skeu-cookie-shine', d: 'M6.6 14.6A12.2 12.2 0 0 1 14.4 6.4'}),
          h('g', {className: 'skeu-cookie-chips'}, dots(CHIPS))))));
}

export const bakeryIndicators = {spinner: Cookie};

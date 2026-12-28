/** On a row of tabs whose edge is drawn, so that a look's CSS can clear its own. */
const CUT = 'data-_skeu-cut';
/** CSS for a look that draws folder tabs. Give it the look's own tab colours, if any. */
export const TABS_CSS = `
[${CUT}].astryx-tab-list { background-image: none !important; }
[${CUT}] .astryx-tab[data-selected] { background: none !important; box-shadow: none !important; }
[${CUT}] .astryx-tab-indicator { display: none !important; }
`;
/**
 * How far a point is outside the front of the folder: everything below the row,
 * and the open tab, which rises out of it with a rounded foot on either side.
 */
export const TAB_EDGE = /* glsl */ `
uniform vec4 u_tab;      // left, top, right, bottom of the open tab
uniform float u_radius;  // of its top corners
uniform vec4 u_card;     // middle and half size of the card it stands on
uniform vec4 u_cardRadii;
float tabEdge(vec2 p) {
  vec2 size = vec2(u_tab.z - u_tab.x, u_tab.w - u_tab.y + 40.) * .5;
  float tab = roundedBox(p - u_tab.xy - size, size, vec4(u_radius, u_radius, 0., 0.));
  float page = u_tab.w - p.y;
  const float FOOT = 11.;
  return max(FOOT, min(tab, page)) - length(max(vec2(FOOT - tab, FOOT - page), 0.));
}
float cardEdge(vec2 p) { return roundedBox(p - u_card.xy, u_card.zw, u_cardRadii); }
`;
/** Finds rows of tabs, for a look that draws them as the top of a folder. */
export function createTabRows() {
    const cut = new Set();
    return {
        /**
         * The uniforms for every row that stands directly on `card`, or on the page
         * with null: what `TAB_EDGE` needs, and the quad from the card's top down to
         * just below the row.
         */
        on(frame, card) {
            const { view } = frame;
            const home = card?.el.closest('[data-_skeu-scene]');
            // Several are drawn side by side at times, each at a place of its own.
            return frame.roots.filter(({ el }) => !home || el === home).flatMap(root => {
                const origin = root.el.getBoundingClientRect();
                const [dx, dy] = [root.x - origin.left, root.y - origin.top];
                return [...(card?.el ?? root.el).querySelectorAll('.astryx-tab-list:not([data-orientation="vertical"])')].flatMap(row => {
                    if (row.closest('[data-_skeu-scene]') !== root.el)
                        return [];
                    if (!card && row.closest('dialog,[popover],[data-astryx-layer-root]'))
                        return [];
                    const under = row.closest('[data-_skeu-lit="sheet"],[data-_skeu-lit="well"],[data-_skeu-lit="layer"],.astryx-card:not([data-variant="transparent"])');
                    const tab = row.querySelector('.astryx-tab[data-selected]');
                    if (under !== (card?.el ?? null) || !tab)
                        return [];
                    const [strip, open] = [row.getBoundingClientRect(), tab.getBoundingClientRect()];
                    if (strip.width < 1 || open.width < 1)
                        return [];
                    const bottom = strip.bottom + dy;
                    const [from, to, high] = card ? [card.x, card.x + card.width, card.y] : [root.x, root.x + root.width, root.y];
                    if (bottom < view.y - 20 || high > view.y + view.height + 20)
                        return [];
                    if (!cut.has(row)) {
                        cut.add(row);
                        row.setAttribute(CUT, '');
                    }
                    return [{
                            u_view: [view.x, view.y, view.width, view.height],
                            u_quad: [from, high, to - from, bottom - high + 8],
                            u_center: [0, 0],
                            u_tab: [Math.max(open.left, strip.left) + dx, open.top + dy, Math.min(open.right, strip.right) + dx, bottom],
                            u_card: card ? [card.x + card.width / 2, card.y + card.height / 2, card.width / 2, card.height / 2] : [0, 0, 1e5, 1e5],
                            u_cardRadii: card?.radii ?? [0, 0, 0, 0],
                        }];
                });
            });
        },
        dispose: () => cut.forEach(row => row.removeAttribute(CUT)),
    };
}

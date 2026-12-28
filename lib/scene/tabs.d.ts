import type { Frame, Shape } from './types.js';
/** CSS for a look that draws folder tabs. Give it the look's own tab colours, if any. */
export declare const TABS_CSS = "\n[data-_skeu-cut].astryx-tab-list { background-image: none !important; }\n[data-_skeu-cut] .astryx-tab[data-selected] { background: none !important; box-shadow: none !important; }\n[data-_skeu-cut] .astryx-tab-indicator { display: none !important; }\n";
/**
 * How far a point is outside the front of the folder: everything below the row,
 * and the open tab, which rises out of it with a rounded foot on either side.
 */
export declare const TAB_EDGE = "\nuniform vec4 u_tab;      // left, top, right, bottom of the open tab\nuniform float u_radius;  // of its top corners\nuniform vec4 u_card;     // middle and half size of the card it stands on\nuniform vec4 u_cardRadii;\nfloat tabEdge(vec2 p) {\n  vec2 size = vec2(u_tab.z - u_tab.x, u_tab.w - u_tab.y + 40.) * .5;\n  float tab = roundedBox(p - u_tab.xy - size, size, vec4(u_radius, u_radius, 0., 0.));\n  float page = u_tab.w - p.y;\n  const float FOOT = 11.;\n  return max(FOOT, min(tab, page)) - length(max(vec2(FOOT - tab, FOOT - page), 0.));\n}\nfloat cardEdge(vec2 p) { return roundedBox(p - u_card.xy, u_card.zw, u_cardRadii); }\n";
/** Finds rows of tabs, for a look that draws them as the top of a folder. */
export declare function createTabRows(): {
    /**
     * The uniforms for every row that stands directly on `card`, or on the page
     * with null: what `TAB_EDGE` needs, and the quad from the card's top down to
     * just below the row.
     */
    on(frame: Frame, card: Shape | null): {
        u_view: number[];
        u_quad: number[];
        u_center: number[];
        u_tab: number[];
        u_card: number[];
        u_cardRadii: [number, number, number, number];
    }[];
    dispose: () => void;
};

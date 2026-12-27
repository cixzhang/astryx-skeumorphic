/**
 * The pool: muted colour, a slow and very faint net of light, and ripples.
 * It also works out once what every card needs: the lean of the water and the
 * curls in the film.
 */
export declare const WATER: string;
/** Lays the pool on the page. It is drawn small, as nothing in it is sharp. */
export declare const LAY = "\nuniform sampler2D u_water;\nuniform vec4 u_view;\nin vec2 v_scene;\nout vec4 color;\nvoid main() {\n  vec2 at = (v_scene - u_view.xy) / u_view.zw;\n  color = vec4(textureLod(u_water, vec2(at.x, 1. - at.y), 0.).rgb + (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) - .5) / 255., 1.);\n}";
/** A card's level middle. Nothing in it is sharp, so it is drawn small. */
export declare const MIDDLE: string;
/** The rolled, wet edge of a card, and what it does to the water beside it. */
export declare const SHEET: string;
/** A field or a groove: a dimple the water has been pressed into. */
export declare const WELL = "\n\nuniform vec2 u_half;\nuniform vec4 u_radii;\nuniform vec4 u_color;\nuniform vec4 u_parentColor;\nuniform float u_press, u_hover, u_focus, u_on, u_opacity, u_id, u_disabled;\nuniform float u_time, u_dpr, u_dark;\nuniform vec2 u_busy; // how far it is into loading, and for how many rounds\nin vec2 v_scene;\nin vec2 v_local;\n/** How far across the soft band is that crosses a loading part once a round: 0 in its middle, 1 at its edge. */\nfloat simmerAt() {\n  float wide = max(20., u_half.x * .4), way = u_half.x + 2.2 * wide;\n  return (v_local.x + .35 * v_local.y - mix(-way, way, fract(u_busy.y))) / wide;\n}\n/** That band, from 0 to 1. A part that is not loading has none. */\nfloat simmer() { float q = simmerAt(); return u_busy.x * exp(-q * q); }\n\nuniform float u_wall; // how far the slope runs in from the edge\nout vec4 color;\n\nconst vec2 LAMP = vec2(-.6, -.8); // toward the window, on the page\n\nvoid main() {\n  float d = roundedBox(v_local, u_half, u_radii);\n  float cover = smoothstep(.5, -.5, d * u_dpr);\n  vec2 n = roundedBoxNormal(v_local, u_half, u_radii);\n  float facing = dot(n, LAMP);\n  float wall = min(u_wall, min(u_half.x, u_half.y));\n  float s = 1. - clamp(-d / wall, 0., 1.);\n  s = s * s * (3. - 2. * s);\n\n  // The surface bends down into it, so the lip outside catches light too.\n  float lip = exp(-max(d, 0.) / 2.6) * (1. - cover);\n  vec4 outside = vec4(vec3(1.) * lip * max(-facing, 0.) * mix(.05, .09, u_dark), lip * max(facing, 0.) * mix(.10, .22, u_dark));\n\n  // Inside, the wall toward the window is in shade and the far one is lit.\n  float shade = s * max(facing, 0.) * mix(.22, .42, u_dark);\n  float lit = s * max(-facing, 0.) * mix(.38, .09, u_dark);\n  // A dimple is a weak lens: it spreads light thin in the middle.\n  float floorLight = (v_local.y / max(u_half.y, 1.)) * mix(.05, .02, u_dark) * (1. - s);\n  vec3 c = u_color.rgb;\n  c = mix(c, vec3(.14, .18, .20) * mix(1., .1, u_dark), shade);\n  c = mix(c, vec3(1.), clamp(lit + max(floorLight, 0.), 0., 1.));\n  float alpha = u_color.a * mix(.80, .92, u_dark) * u_opacity * cover;\n  color = vec4((c + (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) - .5) / 255.) * alpha, alpha) + outside * u_opacity;\n}";
/** Tinted liquid lying in a groove, clear enough to see the groove through. */
export declare const LIQUID: string;
/** A bubble: a button, a knob, or one that has come loose. */
export declare const BUBBLE: string;

/**
 * How far a point one unit up moves up the page. The camera looks down from
 * the reader's side, so the near wall of everything thick is in view.
 */
export declare const TILT = 0.62;
/** A smooth play mat. Nothing on it but the daylight falling off across it. */
export declare const MAT = "\nuniform vec3 u_ground;\nuniform vec2 u_scene;\nin vec2 v_scene;\nout vec4 color;\n\nuniform float u_dark;\nconst float TILT = 0.62;\nconst vec3 LAMP = vec3(-.40, -.53, .748);\nconst vec3 EYE = vec3(0., .527, .850);\n/** Which way shade falls on a level surface, per unit of height. */\nconst vec2 FALL = vec2(.30, .42);\n\n/** Light arriving at a face, where level ground gets exactly one. */\nvec3 arriving(vec3 n, vec3 through, vec3 bounce) {\n  // Light creeps round into the plastic, and comes out in its own colour.\n  vec3 wrap = .10 + .75 * through;\n  vec3 lamp = max((dot(n, LAMP) + wrap) / (1. + wrap), 0.);\n  vec3 level = (LAMP.z + wrap) / (1. + wrap);\n  vec3 warm = mix(vec3(1.02, 1., .97), vec3(1.10, .98, .80), u_dark);\n  vec3 sky = mix(bounce, vec3(1.), .5 + .5 * n.z);\n  float key = mix(.58, .72, u_dark);\n  return (lamp * warm * key + sky * (1. - key)) / (level * warm * key + (1. - key));\n}\n/** What satin plastic mirrors: a pale ceiling, and one window spread wide by the grain. */\nvec3 mirrored(vec3 n) {\n  vec3 r = reflect(-EYE, n);\n  const vec3 TOWARD = vec3(-.30, -.36, .883); // a face tilted this way shows the window\n  float window = exp((dot(n, TOWARD) - 1.) * 15.);\n  vec3 room = mix(vec3(.34, .31, .28), vec3(.85, .88, .92), smoothstep(-.3, 1., r.z));\n  return room * mix(1., .16, u_dark) + window * mix(vec3(4.4, 4.3, 4.1), vec3(1.9, 1.5, 1.), u_dark);\n}\n/** Satin moulded plastic, in linear light. A level face keeps its own colour. */\nvec3 plastic(vec3 albedo, vec3 n, vec3 bounce, float occlusion, float gloss) {\n  // Shade inside a solid colour is deeper colour, not grey.\n  vec3 c = albedo * arriving(n, albedo, bounce) * pow(vec3(occlusion), 1.25 - .8 * sqrt(albedo));\n  float glance = pow(1. - clamp(dot(n, EYE), 0., 1.), 4.);\n  vec3 seen = max(mirrored(n) * (.045 + .30 * glance) - mirrored(vec3(0., 0., 1.)) * .045, 0.);\n  return c + seen * gloss * mix(1., occlusion, .7);\n}\nfloat dither() { return (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) - .5) / 255.; }\n/** Lays a flat colour over premultiplied paint. */\nvec4 lay(vec4 under, vec3 ink, float alpha) { return vec4(ink, 1.) * alpha + under * (1. - alpha); }\n/** Shade is never black: it is the surface's own dusk. */\nvec3 dusk() { return mix(vec3(.23, .17, .19), vec3(.035, .03, .045), u_dark); }\n\nvoid main() {\n  vec2 at = vec2(v_scene.x / max(u_scene.x, 1.), v_scene.y / 1100.);\n  float far = length((at - vec2(.22, .05)) * vec2(1., .75));\n  float light = mix(1.022 - .045 * smoothstep(0., 1.2, far), 1.12 - .26 * smoothstep(0., 1.1, far), u_dark);\n  color = vec4(u_ground * light + dither(), 1.);\n}";
/**
 * Anything that stands up: a slab with rolled edges, found by walking along
 * the line of sight until it meets one. Its silhouette, near wall, edge light
 * and shade then all come from the one shape.
 */
export declare const BODY: string;
/** The mouth a key goes down into: a narrow dark gap with a rolled lip. */
export declare const SOCKET: string;
/** A moulded recess: a tray for words, or a round-bottomed channel. */
export declare const RECESS: string;
/** A round bar lying in a channel. */
export declare const ROD: string;

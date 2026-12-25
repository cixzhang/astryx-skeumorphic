/**
 * The one light everything on the page agrees about.
 *
 * By day it is a window up and to the left: parallel, broad and soft. In the
 * evening it is a warm lamp above the page, so light pools under it, falls off
 * to the edges, and every shadow points away from it.
 */
export declare const LIGHT = "\nuniform float u_sceneWidth;\n\nvec2 lampAt() { return vec2(u_sceneWidth * .4, -260.); }\n\n/** Which way shadows fall, about one unit long. */\nvec2 away(vec2 scene, float dark) {\n  vec2 from = scene - lampAt();\n  return mix(vec2(.42, .9), from / (length(from) + 120.), dark);\n}\n/** What the light does to a colour lying flat at this place. */\nvec3 daylight(vec2 scene, float dark) {\n  float across = scene.x / max(u_sceneWidth, 900.);\n  float down = 1. - exp(-max(scene.y, 0.) / 900.);\n  float fall = smoothstep(0., 1.3, across * .75 + down * .6);\n  vec3 day = mix(vec3(1.004, 1.003, 1.001), vec3(.989, .987, .983), fall);\n  float r = length((scene - lampAt()) / vec2(1.25, 1.));\n  float pool = exp(-r * r / (820. * 820.));\n  vec3 evening = mix(vec3(.80, .78, .77), vec3(1.3, 1.23, 1.12), pool);\n  return mix(day, evening, dark);\n}\n/** Half a level of noise, so long soft gradients do not show as bands. */\nfloat dither(vec2 scene) {\n  vec2 p = floor(scene * 2.);\n  return (hash(p) + hash(p + 71.3) - 1.) / 255.;\n}\n/** Lays a flat colour over premultiplied paint. */\nvec4 lay(vec4 under, vec3 ink, float alpha) {\n  return vec4(ink, 1.) * alpha + under * (1. - alpha);\n}\nconst vec3 UMBER = vec3(.27, .19, .125);\n";

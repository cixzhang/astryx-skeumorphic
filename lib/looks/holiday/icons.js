import { METAL } from './foil.js';
/**
 * Gilded: the same foil as the lettering, lit from the same place as the page
 * scrolls. It is darker gold on snow and pale gold on green, so that it always
 * reads. A status keeps its colour, as enamel with a gold wire round it.
 */
export const GILDED_ICON = /* glsl */ `
#define u_night u_dark
${METAL}
vec4 icon(vec2 p) {
  vec3 c = paint(p);
  float d = away(p);
  float facing = dot(outward(p), normalize(vec2(-.6, -.8)));
  vec3 gold = foil(v_scene);
  float shine = smoothstep(.42, .92, light(gold));
  float inkLight = light(u_ink.rgb), underLight = light(u_under.rgb);
  float isPlain = smoothstep(.17, .13, max(u_ink.r, max(u_ink.g, u_ink.b)) - min(u_ink.r, min(u_ink.g, u_ink.b)));
  float onSnow = smoothstep(.72, .78, underLight) * step(inkLight, .5);
  float onGreen = smoothstep(.45, .38, underLight) * step(.5, inkLight);
  float isGilt = isPlain * max(onSnow, onGreen);
  vec3 leaf = mix(mix(vec3(.31, .2, .04), vec3(.6, .43, .13), shine), mix(vec3(.88, .7, .4), vec3(1., .96, .84), shine), onGreen);
  // Beaten metal: one side of the line faces the light, and the other does not.
  leaf *= 1. - .3 * smoothstep(-1.2, 0., d) * max(-facing, 0.);
  leaf += (1. - leaf) * .3 * smoothstep(-1.2, 0., d) * max(facing, 0.) * mix(.6, 1., onGreen);
  vec3 enamel = u_ink.rgb + (1. - u_ink.rgb) * shine * .16 * smoothstep(-.1, -.7, d);
  vec3 ink = mix(enamel, leaf, isGilt);
  float wash = min(1., c.y * 1.55);
  vec4 pin = over(vec4(ink, 1.) * c.x, vec4(gold, 1.) * wash);
  float wire = laid(p, vec2(-.4, -.5), .45) * (1. - c.x) * .7 * (1. - isGilt);
  float lip = laid(p, vec2(.3, 1.), .4) * (1. - c.z) * mix(.75, .0, max(u_dark, onGreen));
  float shadow = laid(p, vec2(.5, .9), .9) * mix(.12, .4, max(u_dark, onGreen));
  return over(pin, over(vec4(gold, 1.) * wire, vec4(vec3(lip), lip) * (1. - shadow) + vec4(0., 0., 0., shadow)));
}
`;

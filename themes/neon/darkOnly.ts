import {tokenDefaults, type DefinedTheme} from '@astryxdesign/core/theme';

type Block = Record<string, unknown>;
const isBlock = (value: unknown): value is Block => typeof value === 'object' && value !== null && !Array.isArray(value);

/** `light-dark(a, b)` anywhere in a value, as b. */
function darkHalf(value: string): string {
  const start = value.indexOf('light-dark(');
  if (start < 0) return value;
  let depth = 1;
  let comma = 0;
  let end = start + 'light-dark('.length;
  for (; depth && end < value.length; end++) {
    if (value[end] === '(') depth++;
    else if (value[end] === ')') depth--;
    else if (value[end] === ',' && depth === 1) comma ||= end;
  }
  return darkHalf(value.slice(0, start) + value.slice(comma + 1, end - 1).trim() + value.slice(end));
}

function dark(value: unknown, key = ''): unknown {
  if (typeof value === 'string') return darkHalf(value);
  if (Array.isArray(value)) {
    // A token's [light, dark] pair. Other lists are left as lists.
    return key.startsWith('--') && value.length === 2 ? dark(value[1]) : value.map(item => dark(item));
  }
  if (!isBlock(value)) return value;
  const {'@light': _, '@dark': night, ...rest} = value;
  return Object.fromEntries(Object.entries(isBlock(night) ? {...rest, ...night} : rest).map(([k, v]) => [k, dark(v, k)]));
}

/** Core's own tokens that differ by mode, for the ones a theme leaves alone. */
const defaults = Object.fromEntries(
  Object.entries(tokenDefaults).filter(([, value]) => {
    const [, light, night] = /^light-dark\((.+), (.+)\)$/.exec(value) ?? [];
    return light !== night || (!light && value.includes('light-dark('));
  }),
);

/**
 * Keeps only a theme's dark half, with everything it inherits and all that
 * its palette made, so the mode the app asks for changes nothing. The
 * browser's own controls still follow the mode: see neon.fonts.css.
 */
export const darkOnly = (theme: DefinedTheme) =>
  dark({...theme, tokens: {...defaults, ...theme.tokens}}) as DefinedTheme;

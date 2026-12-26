import type {DefinedTheme} from '@astryxdesign/core/theme';

/**
 * The one mode a theme has, or null if it has both, so an app can leave out its
 * mode switch. A theme with both gives its page two colours, one for each. With
 * only one, that colour is dark or light. One not written in hex counts as both.
 */
export function onlyMode({tokens}: DefinedTheme): 'light' | 'dark' | null {
  const page: unknown = tokens['--color-background-body'];
  const [one, other = one] = Array.isArray(page) ? page : [page];
  if (typeof one !== 'string' || one !== other) return null;
  const hex = one.match(/^#([\da-f]{6}|[\da-f]{3})$/i)?.[1];
  if (!hex) return null;
  const size = hex.length / 3;
  const [r, g, b] = [0, 1, 2].map(i => parseInt(hex.slice(i * size, (i + 1) * size).padEnd(2, hex[i * size]), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128 ? 'dark' : 'light';
}

import type { DefinedTheme } from '@astryxdesign/core/theme';
/**
 * The one mode a theme has, or null if it has both, so an app can leave out its
 * mode switch. A theme with both gives its page two colours, one for each. With
 * only one, that colour is dark or light. One not written in hex counts as both.
 */
export declare function onlyMode({ tokens }: DefinedTheme): 'light' | 'dark' | null;

/** What a theme has for one of the ten colours: its hue in degrees, chroma, and lightness from 0 to 1 in each mode. */
type Own = [hue: number, chroma: number, light: number, dark: number];
type Name = 'blue' | 'orange' | 'purple' | 'green' | 'pink' | 'cyan' | 'red' | 'teal' | 'brown' | 'indigo';
export declare function dataColors(chroma: number, deeper?: number, own?: Partial<Record<Name, Own>>): Record<string, [light: string, dark: string]>;

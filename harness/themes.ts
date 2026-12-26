/**
 * Every look the demo can be built in. `theme` is a folder in `themes/`,
 * `swizzles` one in `swizzles/`. A look with no swizzles is CSS alone.
 */
export interface Look {
  slug: string;
  name: string;
  theme: string;
  swizzles?: string;
  line: string;
  /** Not a theme: built only to prove the scene. */
  isHidden?: boolean;
  /** Left out of the site and its pictures. Still checked. */
  isOffSite?: boolean;
  /** It has no light mode, so the demo offers no switch. */
  isDarkOnly?: boolean;
}

export const LOOKS: Look[] = [
  {slug: 'bubble', name: 'Bubble', theme: 'bubble', swizzles: 'bubble', line: 'Soap film and bath water'},
  {slug: 'cardstock', name: 'Cardstock', theme: 'cardstock', swizzles: 'cardstock', line: 'A keepsake album on white paper'},
  {slug: 'neon', name: 'Neon', theme: 'neon', swizzles: 'neon', isDarkOnly: true, line: 'A control room lit by its own switches'},
  {slug: 'hifi', name: 'Hi-Fi', theme: 'hifi', swizzles: 'hifi', isOffSite: true, line: 'Brushed aluminium in soft studio light'},
  {slug: 'bakery', name: 'Bakery', theme: 'bakery', swizzles: 'bakery', line: 'Soft buns, floured baskets and a warm oven'},
  {slug: 'butter', name: 'Butter', theme: 'butter', swizzles: 'butter', isOffSite: true, line: 'Soft butter and blue enamel, after Astryx’s own Butter'},
  {slug: 'toybox', name: 'Toybox', theme: 'toybox', swizzles: 'toybox', isOffSite: true, line: 'Thick satin plastic that is good to press'},
  {slug: 'holiday', name: 'Holiday', theme: 'holiday', swizzles: 'holiday', line: 'Gifts in satin ribbon, on snow or by lamplight'},
  {slug: 'pottery', name: 'Pottery', theme: 'pottery', swizzles: 'pottery', line: 'Pierced porcelain with light behind it'},
  {slug: 'impasto', name: 'Impasto', theme: 'impasto', swizzles: 'impasto', isOffSite: true, line: 'Swipes of oil paint on bare canvas, after Degas'},
  {slug: 'reference', name: 'Reference', theme: 'cardstock', swizzles: 'reference', isHidden: true, line: 'Plain clay, to prove the scene'},
];

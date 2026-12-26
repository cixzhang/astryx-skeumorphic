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
  /** Being worked on now, so listed first. */
  isFocus?: boolean;
  /** Built for the checks, and left out of the gallery. */
  isHidden?: boolean;
}

export const LOOKS: Look[] = [
  {slug: 'bubble', name: 'Bubble', theme: 'bubble', swizzles: 'bubble', isFocus: true, line: 'Soap film and bath water'},
  {slug: 'cardstock', name: 'Cardstock', theme: 'cardstock', swizzles: 'cardstock', isFocus: true, line: 'A keepsake album on white paper'},
  {slug: 'neon', name: 'Neon', theme: 'neon', swizzles: 'neon', isFocus: true, line: 'A control room lit by its own switches'},
  {slug: 'hifi', name: 'Hi-Fi', theme: 'hifi', swizzles: 'hifi', line: 'Brushed aluminium in soft studio light'},
  {slug: 'toybox', name: 'Toybox', theme: 'toybox', swizzles: 'toybox', isFocus: true, line: 'Thick satin plastic that is good to press'},
  {slug: 'holiday', name: 'Holiday', theme: 'holiday', swizzles: 'holiday', line: 'Gifts in satin ribbon, on snow or by lamplight'},
  {slug: 'pottery', name: 'Pottery', theme: 'pottery', swizzles: 'pottery', isFocus: true, line: 'Pierced porcelain with light behind it'},
  {slug: 'impasto', name: 'Impasto', theme: 'impasto', swizzles: 'impasto', line: 'Swipes of oil paint on bare canvas, after Degas'},
  {slug: 'reference', name: 'Reference', theme: 'cardstock', swizzles: 'reference', isHidden: true, line: 'Plain clay, to prove the scene'},
];

/** Every look the demo can wear. `slug` is a folder in `looks/`. */
export interface DemoLook {
  slug: string;
  name: string;
  /** A folder in `themes/`, if it is not the slug. */
  theme?: string;
  line: string;
  /** Not a theme: there only to prove the scene. */
  isHidden?: boolean;
  /** Left out of the site and its pictures. Still checked. */
  isOffSite?: boolean;
}

export const LOOKS: DemoLook[] = [
  {slug: 'bubble', name: 'Bubble', line: 'Soap film and bath water'},
  {slug: 'cardstock', name: 'Cardstock', line: 'A keepsake album on white paper'},
  {slug: 'neon', name: 'Neon', line: 'A control room lit by its own switches'},
  {slug: 'hifi', name: 'Hi-Fi', isOffSite: true, line: 'Brushed aluminium in soft studio light'},
  {slug: 'bakery', name: 'Bakery', line: 'Soft buns, floured baskets and a warm oven'},
  {slug: 'butter', name: 'Butter', line: 'Pats in printed wax paper, after Astryx’s Butter'},
  {slug: 'toybox', name: 'Toybox', isOffSite: true, line: 'Thick satin plastic that is good to press'},
  {slug: 'holiday', name: 'Holiday', line: 'Gifts in satin ribbon, on snow or by lamplight'},
  {slug: 'pottery', name: 'Pottery', line: 'Pierced porcelain with light behind it'},
  {slug: 'impasto', name: 'Impasto', isOffSite: true, line: 'Swipes of oil paint on bare canvas, after Degas'},
  {slug: 'reference', name: 'Reference', theme: 'cardstock', isHidden: true, line: 'Plain clay, to prove the scene'},
];

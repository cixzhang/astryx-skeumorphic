/** Every look the demo can wear. `slug` is a folder in `looks/`. */
export interface DemoLook {
  slug: string;
  name: string;
  /** A folder in `themes/`, if it is not the slug. */
  theme?: string;
  line: string;
  /** Kept off the site: not a theme, or not finished. */
  isHidden?: boolean;
}

export const LOOKS: DemoLook[] = [
  {slug: 'bubble', name: 'Bubble', line: 'Soap film and bath water'},
  {slug: 'cardstock', name: 'Cardstock', line: 'A keepsake album'},
  {slug: 'clouds', name: 'Clouds', isHidden: true, line: 'Parts where you touch it'},
  {slug: 'neon', name: 'Neon', line: 'Lit by its own switches'},
  {slug: 'bakery', name: 'Bakery', line: 'Soft buns, warm oven'},
  {slug: 'butter', name: 'Butter', line: 'Pats in wax paper'},
  {slug: 'holiday', name: 'Holiday', line: 'Gifts in satin ribbon'},
  {slug: 'pottery', name: 'Pottery', line: 'Light through porcelain'},
  {slug: 'reference', name: 'Reference', theme: 'cardstock', isHidden: true, line: 'Plain clay, to prove the scene'},
];

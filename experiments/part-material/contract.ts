/**
 * What a component tells its material, and all it tells it. Plain data, so a
 * React Native component could send the same.
 */
export interface PartInput {
  role: 'sheet' | 'key';
  width: number;
  height: number;
  radius: number;
  /** sRGB, 0 to 1. */
  fill: readonly [number, number, number, number];
  isDark: boolean;
  /** 0 to 1, eased by the host. */
  press: number;
  on: number;
  isDisabled: boolean;
  /** Not in the first proposal. The `plus` build adds these to see what they buy. */
  extra?: {
    /** Top left, top right, bottom right, bottom left. */
    corners: readonly [number, number, number, number];
    hover: number;
    /** Where the part is on the page, and how wide the page is. */
    place?: {x: number; y: number; pageWidth: number};
  };
}

/** Draws one part. `margin` is the room it wants round itself for a shadow. */
export interface PartMaterial {
  margin: number;
  draw: (input: PartInput, dpr: number) => void;
}

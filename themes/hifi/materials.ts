const uri = (svg: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}")`;

/** Metal drawn across an abrasive belt: noise stretched along one axis. */
const belt = (strength: number) => {
  const row = `${strength} 0 0 0 ${(0.5 - strength / 2).toFixed(3)}`;
  return uri(
  `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200">` +
    `<filter id="f" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency=".005 .8" numOctaves="3" seed="3" stitchTiles="stitch"/>` +
    `<feColorMatrix values="${row} ${row} ${row} 0 0 0 0 1"/>` +
    `</filter><rect width="400" height="200" filter="url(#f)"/></svg>`,
  );
};
export const brushedFine = belt(0.16);
export const brushedCoarse = belt(0.2);

/** A slotted machine screw, seen from above, sitting in its countersink. */
const screw = (angle: number) =>
  uri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12">` +
      `<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#f4f5f5"/><stop offset="1" stop-color="#8b9094"/></linearGradient></defs>` +
      `<circle cx="6" cy="6.6" r="5" fill="#fff" fill-opacity=".45"/><circle cx="6" cy="6" r="5" fill="#26292c" fill-opacity=".75"/>` +
      `<circle cx="6" cy="6" r="4.2" fill="url(#g)"/>` +
      `<path d="M2.2 6h7.6" stroke="#2b2e31" stroke-width="1.1" transform="rotate(${angle} 6 6)"/></svg>`,
  );

/** Four screws, none stopped at quite the same angle. */
export const screws = [screw(28), screw(-52), screw(75), screw(8)].join(', ');

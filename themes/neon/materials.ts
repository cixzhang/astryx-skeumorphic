/** Painted brick in running bond: dark mortar, a lit top edge on each brick. */
const course = (y: number, joints: number[]) =>
  `<path d="M0 ${y}h112" stroke="#000" stroke-opacity=".09" stroke-width="3"/>` +
  `<path d="M0 ${y + 2.5}h112" stroke="#fff" stroke-opacity=".06"/>` +
  joints
    .map(x => `<path d="M${x} ${y}v28" stroke="#000" stroke-opacity=".09" stroke-width="3"/>`)
    .join('');

export const brick = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="112" height="56">${course(1.5, [28, 84])}${course(29.5, [0, 56, 112])}</svg>`,
).replace(/'/g, '%27')}")`;

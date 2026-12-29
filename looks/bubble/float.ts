import type {Frame, Shape} from 'astryx-skeuomorphic/scene';

/** What moves as one: a card, a button, or a whole group of joined buttons. */
interface Floater {
  phase: number;
  /** What the element is offset by now, in pixels. */
  x: number;
  y: number;
  /** The push of a passing ripple: a spring's place and speed. */
  heave: number;
  speed: number;
  /** 0 to 1. Parts hold still under the pointer and while in use. */
  calm: number;
  /** This frame's change, for the shapes measured before it. */
  dx: number;
  dy: number;
}
interface Skin {
  wasDown: boolean;
  /** Seconds since it was let go. */
  since: number;
}

/** Whole steps of an eighth of a pixel: too small to see, and most frames none. */
const step = (value: number) => Math.round(value * 8) / 8;
/** How fast a ripple runs, in pixels a second. The shaders use it too. */
export const RIPPLE_SPEED = 230;
const WOBBLE_SECONDS = 1.6;

const hostOf = ({el, kind, target}: Shape): HTMLElement | null => {
  // Dialogs, menus and toasts are placed by Core, and drawers touch the screen's edge.
  if (kind === 'sheet') return el.dataset._skeuScene === 'layer' ? null : el;
  if (target === 'chat-message-bubble') return el;
  if (target === 'chip' || target === 'avatar') return el;
  if (target !== 'button' && target !== 'toggle-button') return null;
  return el.closest<HTMLElement>('.astryx-button-group') ?? el;
};

/**
 * Bobs the real elements, so text and hit areas move with the drawing. It sets
 * `translate`, which no Astryx part it touches uses for itself.
 */
export function createFloat() {
  const floaters = new Map<HTMLElement, Floater>();
  const skins = new WeakMap<HTMLElement, Skin>();

  const settle = (el: HTMLElement) => {
    el.style.removeProperty('translate');
    floaters.delete(el);
  };

  /** Moves everything on by one frame, and the measured shapes with it. */
  const update = (frame: Frame, dt: number) => {
    if (frame.reducesMotion) {
      [...floaters.keys()].forEach(settle);
      return;
    }
    const present = new Set<HTMLElement>();
    const shifts = new Map<Shape, [number, number]>();
    for (const shape of frame.shapes) {
      const host = hostOf(shape);
      const up = shape.parent && shifts.get(shape.parent);
      let [sx, sy] = up ?? [0, 0];
      if (host) {
        let float = floaters.get(host);
        if (!float) {
          // The golden ratio spreads any run of phases evenly, so no two
          // neighbours rise together.
          float = {phase: (shape.id * 0.618) % 1, x: 0, y: 0, heave: 0, speed: 0, calm: 1, dx: 0, dy: 0};
          floaters.set(host, float);
        }
        if (!present.has(host)) {
          present.add(host);
          const isSheet = shape.kind === 'sheet';
          const inUse = Math.max(shape.focus, shape.press, shape.hover * (isSheet ? 0.6 : 1));
          float.calm += (inUse - float.calm) * (1 - Math.exp(-dt / 0.5));

          let push = 0;
          const [cx, cy] = [shape.x + shape.width / 2, shape.y + shape.height / 2];
          for (const {x, y, age} of frame.taps) {
            const reach = Math.hypot(cx - x, cy - y);
            // The part that was pressed squashes instead.
            if (reach < Math.max(shape.width, shape.height) / 2) continue;
            const ring = (reach - age * RIPPLE_SPEED) / 34;
            push += Math.exp(-ring * ring - reach / 260) * (isSheet ? 60 : 170);
          }
          float.speed += (-push - float.heave * 120 - float.speed * 6) * dt;
          float.heave = Math.max(-3, Math.min(3, float.heave + float.speed * dt));

          const turn = float.phase * Math.PI * 2;
          const rate = (isSheet ? 0.62 : 0.95) + float.phase * 0.3;
          const reach = (isSheet ? 1.5 : 1.3) * (1 - float.calm);
          const x = step(Math.sin(frame.time * rate * 0.61 + turn * 2) * reach * 0.45);
          const y = step(Math.sin(frame.time * rate + turn) * reach + float.heave);
          [float.dx, float.dy] = [x - float.x, y - float.y];
          if (float.dx || float.dy) host.style.translate = `${x}px ${y}px`;
          [float.x, float.y] = [x, y];
        }
        sx += float.dx;
        sy += float.dy;
      }
      shifts.set(shape, [sx, sy]);
      shape.x += sx;
      shape.y += sy;
    }
    for (const el of floaters.keys()) if (!present.has(el)) settle(el);
  };

  /** How far out of round a part is after being let go, from -1 to 1. */
  const wobble = (shape: Shape, taps: Frame['taps'], dt: number) => {
    let skin = skins.get(shape.el);
    // A message has just been blown, so it arrives still ringing.
    if (!skin) skins.set(shape.el, (skin = {wasDown: false, since: shape.target === 'chat-message-bubble' ? 0 : 9}));
    const isDown = shape.press > 0.5;
    if (skin.wasDown !== isDown) skin.since = 0;
    else skin.since += dt;
    skin.wasDown = isDown;
    // A quick tap can be over before a frame sees it held.
    for (const {x, y, age} of taps) {
      if (x > shape.x && x < shape.x + shape.width && y > shape.y && y < shape.y + shape.height) skin.since = Math.min(skin.since, age);
    }
    return skin.since > WOBBLE_SECONDS ? 0 : Math.exp(-skin.since * 3.4) * Math.sin(skin.since * 24);
  };

  /** Seconds since a part was last pressed or let go. */
  const since = (shape: Shape) => skins.get(shape.el)?.since ?? Infinity;

  return {update, wobble, since, dispose: () => [...floaters.keys()].forEach(settle)};
}

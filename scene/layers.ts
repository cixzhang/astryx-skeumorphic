import {createIconPass, createIconTracker, type Icon, type IconPass, type IconTracker} from './icons.js';
import {createKit} from './kit.js';
import {createTracker, type Tracker} from './tracker.js';
import type {Surroundings} from './reader.js';
import type {Drawer, Frame, Material, Part} from './types.js';

/**
 * What opens above the page. The page's canvas is under these, so each gets a
 * small canvas of its own. Tooltips are too small and brief to need one.
 */
const SURFACES = [
  ['dialog.astryx-dialog, dialog.astryx-alert-dialog', 'dialog'],
  ['.astryx-popover', 'popover'],
  ['.astryx-hover-card', 'popover'],
  ['.astryx-context-menu', 'popover'],
  ['.astryx-toast', 'toast'],
  ['.astryx-drawer, .astryx-mobile-nav-drawer', 'drawer'],
  ['.astryx-bottom-sheet', 'drawer'],
] as const;
const ANY_SURFACE = SURFACES.map(([selector]) => selector).join(',');

/** Room round each layer in the shared drawing, for shadows that spill. */
const GAP = 32;
/** The drawing grows in steps, so a layer that changes size does not remake it. */
const STEP = 128;
const FOLLOW_MS = 500;
/** Attributes that a theme puts its name and mode in. */
const THEMING = new Set(['data-astryx-theme', 'data-theme', 'data-astryx-media']);

interface Layer {
  readonly el: HTMLElement;
  readonly canvas: HTMLCanvasElement;
  readonly tracker: Tracker;
  readonly icons: IconTracker | null;
  /** Where it is in the shared drawing. */
  x: number;
  width: number;
  height: number;
  needsScan: boolean;
  /** Its canvas has a picture on it. */
  isDrawn: boolean;
}

/** A place on one element. */
interface Spot { el: HTMLElement; x: number; y: number }

/** One look, and the elements to draw with it. */
export interface Source {
  material: Material;
  extraParts?: readonly Part[];
  /** The look's shader for icons. */
  icons?: string;
  /** The elements that show now, each with the name its own shape gets. */
  find: () => (readonly [el: HTMLElement, target: string])[];
  /** What a frame takes from the theme round an element. */
  look: (el: HTMLElement) => Surroundings;
  /** Told that the theme or mode round its elements changed. */
  forget?: () => void;
  /**
   * They are part of the page and there from the start, not opened by someone.
   * Their look is made ready when the page is idle, and until then CSS shows.
   */
  isInPage?: boolean;
  /** Its light keeps its place in the window, so scrolling changes how it looks. */
  followsScroll?: boolean;
}

/** The dialogs, menus and toasts that belong to the theme `root` is in. */
export function findOpened(root: HTMLElement) {
  const theme = root.closest('[data-astryx-theme]')?.getAttribute('data-astryx-theme');
  return [...document.querySelectorAll<HTMLElement>(ANY_SURFACE)]
    .filter(el => el.closest('[data-astryx-theme]')?.getAttribute('data-astryx-theme') === theme)
    .map(el => [el, SURFACES.find(([selector]) => el.matches(selector))![1]] as const);
}

interface Group {
  readonly source: Source;
  readonly layers: Map<HTMLElement, Layer>;
  drawer: Drawer | null;
  iconPass: IconPass | null;
  hasFailed: boolean;
  /** Keep drawing until this time. */
  until: number;
  /** Room it needs in the shared drawing. */
  width: number;
  height: number;
}

export type Layers = ReturnType<typeof createLayers>;

/**
 * Draws elements that cannot be on the page's canvas: dialogs, menus and toasts,
 * which are above it, and cards in a theme of their own. All share one hidden
 * WebGL canvas, whatever their looks. Each look in turn draws its elements side
 * by side there, and each is copied to a plain canvas behind that element's
 * content. A look is made ready while the page is idle.
 */
export function createLayers(sources: readonly Source[]) {
  const whenIdle = globalThis.requestIdleCallback ?? ((run: () => void) => window.setTimeout(run, 600));
  const cancelIdle = globalThis.cancelIdleCallback ?? clearTimeout;
  const canvas = document.createElement('canvas');
  // Materials may look at what the canvas is in. Here, that is nothing.
  document.createElement('div').append(canvas);
  const abort = new AbortController();
  const {signal} = abort;
  const groups = sources.map((source): Group => ({source, layers: new Map(), drawer: null, iconPass: null, hasFailed: false, until: 0, width: STEP, height: STEP}));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const isEmpty = () => groups.every(({layers}) => !layers.size);

  let gl: WebGL2RenderingContext | null = null;
  let isOn = false;
  let raf = 0;
  let idle = 0;
  let last = 0;
  let time = 0;
  let pointer: Spot | null = null;
  let taps: (Spot & {age: number})[] = [];

  const warm = (group: Group) => {
    if (group.drawer || group.hasFailed || !isOn) return;
    gl ??= canvas.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'low-power'});
    if (!gl || gl.isContextLost()) return;
    try {
      const kit = createKit(gl);
      group.iconPass = group.source.icons ? createIconPass(kit, group.source.icons) : null;
      group.drawer = group.source.material(kit);
      // Drivers put off the last of the work until something is drawn.
      if (!group.source.isInPage) paint(group, 0);
    } catch (error) {
      // Its elements keep their CSS look.
      console.error(error);
      group.drawer = null;
      group.hasFailed = true;
    }
  };

  /** One look at a time, so that no wait is long enough to notice. */
  const warmNext = () => {
    idle = 0;
    const next = groups.find(group => !group.drawer && !group.hasFailed && (!group.source.isInPage || group.source.find().length > 0));
    if (!next || !isOn || gl?.isContextLost()) return;
    warm(next);
    follow(FOLLOW_MS, next);
    if (gl) warmSoon();
  };
  const warmSoon = () => {
    if (!idle) idle = whenIdle(warmNext, {timeout: 3000}) as number;
  };

  const close = (group: Group, layer: Layer) => {
    group.layers.delete(layer.el);
    layer.tracker.dispose();
    layer.icons?.dispose();
    layer.canvas.remove();
    layer.el.removeAttribute('data-skeu-scene');
  };

  const closeAll = (group: Group) => [...group.layers.values()].forEach(layer => close(group, layer));

  const open = (group: Group, el: HTMLElement, target: string) => {
    const own = document.createElement('canvas');
    own.setAttribute('aria-hidden', 'true');
    own.setAttribute('data-skeu-canvas', '');
    own.style.cssText = 'position:absolute;z-index:-1;pointer-events:none;margin:0;border:0;max-width:none;max-height:none';
    // Last, so React's own children keep their places.
    el.append(own);
    el.setAttribute('data-skeu-scene', 'layer');
    const tracker = createTracker(el, group.source.extraParts, target);
    group.layers.set(el, {
      el, canvas: own, tracker, icons: group.source.icons ? createIconTracker(el, tracker) : null, x: 0, width: 0, height: 0, needsScan: true, isDrawn: false,
    });
  };

  /** Matches the canvases to the elements that show right now. */
  const sync = (group: Group) => {
    const {source, layers} = group;
    const showing = new Map(source.find().filter(([el]) => el.getClientRects().length > 0 && el.offsetWidth > 0));
    for (const layer of [...layers.values()]) if (!showing.has(layer.el) || !layer.canvas.isConnected) close(group, layer);
    if (!showing.size) return;
    if (!group.drawer) {
      if (source.isInPage) warmSoon();
      else warm(group);
    }
    if (group.drawer) for (const [el, target] of showing) if (!layers.has(el)) open(group, el, target);
  };

  const paint = (group: Group, dt: number) => {
    const list = [...group.layers.values()];
    let x = GAP;
    let tallest = 0;
    let isSettled = true;
    let hasChanged = false;
    const shapes: Frame['shapes'] = [];
    const icons: Icon[] = [];
    for (const layer of list) {
      const {el, tracker} = layer;
      if (layer.needsScan) {
        layer.needsScan = false;
        tracker.scan();
        layer.icons?.scan();
      }
      Object.assign(layer, {x, width: el.offsetWidth, height: el.offsetHeight});
      const measured = tracker.measure(dt, motion.matches);
      isSettled &&= measured.isSettled;
      for (const shape of measured.shapes) {
        shape.x += x;
        shape.y += GAP;
        shapes.push(shape);
      }
      const marks = layer.icons?.measure(x, GAP);
      if (marks) {
        icons.push(...marks.icons);
        hasChanged ||= marks.hasChanged;
      }
      x += layer.width + GAP * 2;
      tallest = Math.max(tallest, layer.height);
    }
    Object.assign(group, {width: Math.ceil((x + GAP) / STEP) * STEP, height: Math.ceil((tallest + GAP * 2) / STEP) * STEP});
    const used = groups.filter(each => each === group || each.layers.size > 0);
    const width = Math.max(...used.map(each => each.width));
    const height = Math.max(...used.map(each => each.height));
    const surroundings = group.source.look(list[0]?.el ?? document.body);
    const dpr = Math.min(devicePixelRatio, 2);
    const [w, h] = [Math.round(width * dpr), Math.round(height * dpr)];
    // Never smaller for one look than for another, or it would be remade each time.
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, {width: w, height: h});
    const place = (at: {el: HTMLElement; x: number; y: number} | null) => {
      const layer = at && group.layers.get(at.el);
      return layer ? {x: at.x + layer.x, y: at.y + GAP} : null;
    };
    const sizeOf = (layer: Layer) => [Math.round(layer.width * dpr), Math.round(layer.height * dpr)] as const;
    const canKeep = !hasChanged && list.every(layer => {
      const [cw, ch] = sizeOf(layer);
      return layer.isDrawn && layer.canvas.width === cw && layer.canvas.height === ch;
    });
    const frame: Frame = {
      canKeep,
      shapes, dpr, time, dt,
      view: {x: 0, y: 0, width, height},
      sceneWidth: width,
      sceneHeight: height,
      pointer: place(pointer),
      taps: taps.flatMap(tap => {
        const at = place(tap);
        return at ? [{...at, age: tap.age}] : [];
      }),
      ...surroundings,
    };
    const answer = group.drawer!.draw(frame);
    if (answer === 'kept') return true;
    group.iconPass?.draw(frame, icons);
    for (const layer of list) {
      const {el, canvas: own, tracker, x: from, width: cssWidth, height: cssHeight} = layer;
      const [cw, ch] = sizeOf(layer);
      layer.isDrawn = true;
      if (own.width !== cw || own.height !== ch) Object.assign(own, {width: cw, height: ch});
      const {borderRadius} = getComputedStyle(el);
      Object.assign(own.style, {
        left: `${el.scrollLeft - el.clientLeft}px`, top: `${el.scrollTop - el.clientTop}px`,
        width: `${cssWidth}px`, height: `${cssHeight}px`, borderRadius,
      });
      const context = own.getContext('2d')!;
      context.drawImage(canvas, Math.round(from * dpr), Math.round(GAP * dpr), cw, ch, 0, 0, cw, ch);
      tracker.paintRows(context, dpr);
      tracker.cover();
      layer.icons?.cover();
    }
    return answer || !isSettled;
  };

  const tick = (now: number) => {
    raf = 0;
    if (!isOn) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    if (!motion.matches) time += dt;
    taps = taps.map(tap => ({...tap, age: tap.age + dt})).filter(tap => tap.age < 4);
    let isBusy = false;
    for (const group of groups) {
      if (now > group.until) continue;
      sync(group);
      if (!group.drawer || !group.layers.size) continue;
      if (paint(group, dt)) group.until = Math.max(group.until, now + 100);
      isBusy ||= now < group.until;
    }
    if (isBusy) raf = requestAnimationFrame(tick);
  };

  /** Draws the next frame, and keeps going for as long as things may move. */
  const follow = (ms = FOLLOW_MS, only?: Group) => {
    if (!isOn) return;
    for (const group of only ? [only] : groups) group.until = Math.max(group.until, performance.now() + ms);
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  /** What happens inside an element is news to its own look, and to no other. */
  const groupOf = (target: EventTarget | null) =>
    target instanceof Node ? groups.find(({layers}) => [...layers.keys()].some(el => el.contains(target))) : undefined;

  const recolor = (group: Group) => {
    group.source.forget?.();
    for (const layer of group.layers.values()) {
      layer.tracker.repaint();
      layer.needsScan = true;
    }
    if (group.layers.size) follow(FOLLOW_MS, group);
  };

  const mutations = new MutationObserver(list => {
    const woken = new Set<Group | undefined>();
    for (const {target, type, attributeName, addedNodes, removedNodes} of list) {
      if (attributeName?.startsWith('data-skeu') || (target as Element).hasAttribute?.('data-skeu-canvas')) continue;
      const nodes = [...addedNodes, ...removedNodes];
      if (nodes.length && nodes.every(node => node instanceof Element && node.hasAttribute('data-skeu-canvas'))) continue;
      const group = groupOf(target);
      woken.add(group);
      if (type === 'attributes' && attributeName === 'style') continue;
      if (group) for (const layer of group.layers.values()) if (layer.el.contains(target)) layer.needsScan = true;
      // The page tells of its own change of theme; one nested in it does not.
      if (THEMING.has(attributeName ?? '')) {
        for (const each of groups) if (each.source.isInPage && [...each.layers.keys()].some(el => target.contains(el))) recolor(each);
      }
    }
    if (woken.has(undefined) && (!isEmpty() || groups.some(({source}) => source.find().length))) follow();
    else woken.forEach(group => group && follow(FOLLOW_MS, group));
  });

  const at = (event: PointerEvent) => {
    const el = (event.target as Element).closest?.<HTMLElement>('[data-skeu-scene="layer"]');
    if (!el) return null;
    const box = el.getBoundingClientRect();
    return {el, x: event.clientX - box.left, y: event.clientY - box.top};
  };
  const listen = (target: EventTarget, names: string[], run: (event: Event) => void) =>
    names.forEach(name => target.addEventListener(name, run, {signal, passive: true, capture: true}));
  // A popover opens with no change to the document, only this.
  listen(document, ['beforetoggle', 'toggle'], () => follow());
  listen(window, ['resize', 'pointerup', 'pointercancel', 'keydown', 'keyup', 'focusin', 'focusout',
    'transitionrun', 'transitionend', 'animationstart', 'input', 'change'], ({target}) => !isEmpty() && follow(FOLLOW_MS, groupOf(target)));
  // The page carries its cards along as it scrolls, so most need no new picture.
  // Those lit from a place in the window do. What is above the page may not move.
  listen(window, ['scroll'], ({target}) => {
    const own = groupOf(target);
    for (const group of own ? [own] : groups) {
      if (!group.layers.size) continue;
      if (own || !group.source.isInPage) follow(FOLLOW_MS, group);
      else if (group.source.followsScroll && [...group.layers.keys()].some(el => target instanceof Node && target.contains(el))) follow(120, group);
    }
  });
  listen(window, ['pointermove'], event => {
    if (isEmpty() || (event as PointerEvent).pointerType !== 'mouse') return;
    const left = pointer && groupOf(pointer.el);
    pointer = at(event as PointerEvent);
    const entered = pointer && groupOf(pointer.el);
    if (entered) follow(120, entered);
    // Lets what was under the pointer go back to rest.
    if (left && left !== entered) follow(FOLLOW_MS, left);
  });
  listen(window, ['pointerdown'], event => {
    const tap = isEmpty() ? null : at(event as PointerEvent);
    if (!tap) return;
    taps = [...taps.slice(-3), {...tap, age: 0}];
    follow(FOLLOW_MS, groupOf(tap.el));
  });
  listen(canvas, ['webglcontextrestored'], () => {
    warmSoon();
    follow();
  });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    for (const group of groups) {
      group.drawer = null;
      closeAll(group);
    }
  }, {signal});

  const stop = () => {
    isOn = false;
    cancelAnimationFrame(raf);
    raf = 0;
    cancelIdle(idle);
    idle = 0;
    mutations.disconnect();
    groups.forEach(closeAll);
  };
  return {
    start() {
      if (isOn) return;
      isOn = true;
      mutations.observe(document.body, {subtree: true, childList: true, attributes: true});
      warmSoon();
      follow();
    },
    stop,
    recolor() {
      groups.forEach(recolor);
    },
    dispose() {
      abort.abort();
      stop();
      for (const group of groups) {
        group.drawer?.dispose?.();
        group.drawer = null;
      }
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

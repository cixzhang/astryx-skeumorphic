import {createIconPass, createIconTracker, type Icon, type IconPass, type IconTracker} from './icons.js';
import {createKit} from './kit.js';
import {createInscriber, type Inscriber} from './letters.js';
import {createPicturePass, createPictureTracker, meet, type PicturePass, type PictureTracker, type Piece} from './pictures.js';
import {followStrokes, type Mark} from './strokes.js';
import {createTracker, isNews, readScrolled, type Tracker} from './tracker.js';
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
/** The name `find` gives a scroller in the page, which has the page's ground and no edge of its own. */
export const REGION = 'region';
/** Drawn past the ends of what shows in a scroller, so that a scroll shows no bare edge. */
const OVERSCAN = 160;
/** A scroller's canvas fades out along its edge, into the page's own ground. */
const FEATHER = 10;
/** Attributes that a theme puts its name and mode in. */
const THEMING = new Set(['data-astryx-theme', 'data-theme', 'data-astryx-media']);

interface Layer {
  readonly el: HTMLElement;
  readonly canvas: HTMLCanvasElement;
  readonly tracker: Tracker;
  readonly icons: IconTracker | null;
  readonly pictures: PictureTracker | null;
  readonly isRegion: boolean;
  /** Where it is in the shared drawing, and how much is drawn before what shows. */
  x: number;
  lead: readonly [x: number, y: number];
  /** How far it has scrolled, held to what it can. */
  scroll: readonly [x: number, y: number];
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
  givesLight?: boolean;
  /** The look's shader for icons. */
  icons?: string;
  /** And for charts and illustrations. */
  pictures?: string;
  /** And for words a selection slides over. */
  letters?: string;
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
  /** It is changed by what is drawn over its layers. */
  followsTouch?: boolean;
  /** It may leave corners clear. */
  hasLooseEdges?: boolean;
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
  picturePass: PicturePass | null;
  inscriber: Inscriber | null;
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
  const groups = sources.map((source): Group => ({source, layers: new Map(), drawer: null, iconPass: null, picturePass: null, inscriber: null, hasFailed: false, until: 0, width: STEP, height: STEP}));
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
  let marks: Mark[] = [];

  const warm = (group: Group) => {
    if (group.drawer || group.hasFailed || !isOn) return;
    gl ??= canvas.getContext('webgl2', {alpha: true, antialias: false, powerPreference: 'low-power'});
    if (!gl || gl.isContextLost()) return;
    try {
      const kit = createKit(gl);
      group.iconPass = group.source.icons ? createIconPass(kit, group.source.icons) : null;
      group.picturePass = group.source.pictures ? createPicturePass(kit, group.source.pictures) : null;
      group.inscriber = group.source.letters ? createInscriber(kit, group.source.letters) : null;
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
    layer.pictures?.dispose();
    layer.canvas.remove();
    layer.el.removeAttribute('data-_skeu-scene');
    layer.el.removeAttribute('data-_skeu-region');
  };

  const closeAll = (group: Group) => [...group.layers.values()].forEach(layer => close(group, layer));

  const open = (group: Group, el: HTMLElement, target: string) => {
    const own = document.createElement('canvas');
    own.setAttribute('aria-hidden', 'true');
    own.setAttribute('data-_skeu-canvas', '');
    own.style.cssText = 'position:absolute;z-index:-1;pointer-events:none;margin:0;border:0;max-width:none;max-height:none';
    // Last, so React's own children keep their places.
    el.append(own);
    el.setAttribute('data-_skeu-scene', 'layer');
    if (target === REGION) el.setAttribute('data-_skeu-region', '');
    const isRegion = target === REGION;
    const tracker = createTracker(el, group.source, isRegion ? undefined : target);
    group.layers.set(el, {
      el, canvas: own, tracker, icons: group.source.icons ? createIconTracker(el, tracker) : null, pictures: group.source.pictures ? createPictureTracker(el, tracker) : null, isRegion, x: 0, lead: [0, 0], scroll: [0, 0], width: 0, height: 0, needsScan: true, isDrawn: false,
    });
  };

  /** Matches the canvases to the elements that show right now. */
  const sync = (group: Group) => {
    const {source, layers} = group;
    const showing = new Map(source.find().filter(([el]) => el.getClientRects().length > 0 && el.offsetWidth > 0));
    for (const layer of [...layers.values()]) if (!showing.has(layer.el) || !layer.canvas.isConnected) close(group, layer);
    if (!showing.size) return;
    if (!group.drawer) {
      if (source.isInPage || [...showing.values()].every(target => target === REGION)) warmSoon();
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
    const pieces: Piece[] = [];
    const roots: Frame['roots'] = [];
    for (const layer of list) {
      const {el, tracker} = layer;
      if (layer.needsScan) {
        layer.needsScan = false;
        tracker.scan();
        layer.icons?.scan();
        layer.pictures?.scan();
      }
      const {isRegion} = layer;
      const box = el.getBoundingClientRect();
      const {x: across, y: down} = readScrolled(el, layer.canvas);
      const scroll = [across.at, down.at];
      const [showsX, showsY] = isRegion ? [el.clientWidth, el.clientHeight] : [el.offsetWidth, el.offsetHeight];
      let [lead, tail] = [[0, 0], [0, 0]];
      if (isRegion) {
        lead = [Math.min(OVERSCAN, across.before), Math.min(OVERSCAN, down.before)];
        tail = [Math.min(OVERSCAN, across.after), Math.min(OVERSCAN, down.after)].map(Math.floor);
      }
      const size = [showsX + lead[0] + tail[0], showsY + lead[1] + tail[1]];
      const measured = tracker.measure(dt, motion.matches);
      isSettled &&= measured.isSettled;
      // From where the shapes were measured, the top of what it holds, to where it is drawn.
      const away = (shape?: Frame['shapes'][number]) => (shape?.el === el ? [0, 0] : [lead[0] - scroll[0], lead[1] - scroll[1]]);
      const near = measured.shapes.filter(shape => {
        const [ax, ay] = away(shape);
        return !isRegion || (shape.x + ax < size[0] + GAP && shape.x + ax + shape.width > -GAP && shape.y + ay < size[1] + GAP && shape.y + ay + shape.height > -GAP);
      });
      // A part that runs out of the side of a scroller must not reach what is drawn beside it.
      const spill = isRegion ? Math.max(0, ...near.map(shape => -shape.x - away(shape)[0])) : 0;
      x += Math.ceil(spill);
      Object.assign(layer, {x, lead, scroll, width: size[0], height: size[1]});
      // Mid-bounce the canvas is as far off as what it holds.
      const place = [box.left + scroll[0] - el.scrollLeft - lead[0] - x, box.top + scroll[1] - el.scrollTop - lead[1] - GAP] as const;
      roots.push({el, x: x + lead[0], y: GAP + lead[1], width: showsX, height: showsY});
      for (const shape of near) {
        const [ax, ay] = away(shape);
        shape.x += x + ax;
        shape.y += GAP + ay;
        shape.place = place;
        shapes.push(shape);
      }
      const after = isRegion ? Math.max(0, ...near.map(shape => shape.x + shape.width - x - size[0])) : 0;
      const marks = layer.icons?.measure(x + lead[0] - scroll[0], GAP + lead[1] - scroll[1]);
      if (marks) {
        icons.push(...marks.icons);
        hasChanged ||= marks.hasChanged;
      }
      const drawings = layer.pictures?.measure(x + lead[0] - scroll[0], GAP + lead[1] - scroll[1]);
      if (drawings) {
        // Nor may a drawing that has scrolled out of it.
        const [right, bottom] = [x + size[0], GAP + size[1]];
        pieces.push(...drawings.pieces.filter(({box}) => box[0] < right && box[1] < bottom && box[0] + box[2] > x && box[1] + box[3] > GAP)
          .map(piece => ({...piece, clip: {box: meet(piece.clip?.box ?? piece.box, [x, GAP, size[0], size[1]]), radii: piece.clip?.radii ?? ([0, 0, 0, 0] as const)}})));
        hasChanged ||= drawings.hasChanged;
        isSettled &&= drawings.isSettled;
      }
      x += layer.width + Math.ceil(after) + GAP * 2;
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
      return layer ? {x: at.x + layer.x + layer.lead[0], y: at.y + GAP + layer.lead[1]} : null;
    };
    const placeTaps = () => taps.flatMap(tap => {
      const at = place(tap);
      return at ? [{...at, age: tap.age}] : [];
    });
    const sizeOf = (layer: Layer) => [Math.round(layer.width * dpr), Math.round(layer.height * dpr)] as const;
    const touch = group.picturePass?.feel(place(pointer), placeTaps(), pieces, dt, motion.matches);
    const canKeep = !hasChanged && !touch?.isTouched && list.every(layer => {
      const [cw, ch] = sizeOf(layer);
      return layer.isDrawn && layer.canvas.width === cw && layer.canvas.height === ch;
    });
    const frame: Frame = {
      canKeep, roots,
      isPage: false, place: shapes[0]?.place ?? [0, 0], windowWidth: innerWidth, windowHeight: innerHeight,
      words: () => [],
      shapes, dpr, time, dt,
      view: {x: 0, y: 0, width, height},
      sceneWidth: width,
      sceneHeight: height,
      pointer: place(pointer),
      strokes: marks.flatMap(({el, isHeld, x0, y0, x1, y1}) => {
        const layer = group.layers.get(el);
        if (!layer) return [];
        const [dx, dy] = [layer.x + layer.lead[0], GAP + layer.lead[1]];
        return [{x0: x0 + dx, y0: y0 + dy, x1: x1 + dx, y1: y1 + dy, isHeld}];
      }),
      taps: placeTaps(),
      ...surroundings,
    };
    const answer = group.drawer!.draw(frame);
    marks = marks.filter(({el}) => !group.layers.has(el));
    if (answer === 'kept') return true;
    group.picturePass?.draw(frame, pieces);
    group.iconPass?.draw(frame, icons);
    group.inscriber?.draw(frame);
    if (gl && !group.source.hasLooseEdges) {
      // Whatever it did to the canvas's alpha, its picture is solid.
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.disable(gl.SCISSOR_TEST);
      gl.colorMask(false, false, false, true);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.colorMask(true, true, true, true);
    }
    for (const layer of list) {
      const {el, isRegion, lead, scroll, canvas: own, tracker, x: from, width: cssWidth, height: cssHeight} = layer;
      const [cw, ch] = sizeOf(layer);
      layer.isDrawn = true;
      if (own.width !== cw || own.height !== ch) Object.assign(own, {width: cw, height: ch});
      const {borderRadius} = getComputedStyle(el);
      Object.assign(own.style, {
        left: `${scroll[0] - lead[0] - (isRegion ? 0 : el.clientLeft)}px`, top: `${scroll[1] - lead[1] - (isRegion ? 0 : el.clientTop)}px`,
        width: `${cssWidth}px`, height: `${cssHeight}px`, borderRadius: isRegion ? '' : borderRadius,
      });
      const context = own.getContext('2d')!;
      if (group.source.hasLooseEdges) context.clearRect(0, 0, cw, ch);
      context.drawImage(canvas, Math.round(from * dpr), Math.round(GAP * dpr), cw, ch, 0, 0, cw, ch);
      if (isRegion) {
        context.globalCompositeOperation = 'destination-out';
        const soft = FEATHER * dpr;
        for (const [x0, y0, x1, y1] of [[0, 0, soft, 0], [0, 0, 0, soft], [cw, 0, cw - soft, 0], [0, ch, 0, ch - soft]]) {
          const fade = context.createLinearGradient(x0, y0, x1, y1);
          fade.addColorStop(0, '#000');
          fade.addColorStop(1, '#0000');
          context.fillStyle = fade;
          context.fillRect(0, 0, cw, ch);
        }
        context.globalCompositeOperation = 'source-over';
      } else tracker.paintRows(context, dpr);
      tracker.cover();
      layer.icons?.cover();
      layer.pictures?.cover();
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
      // Counted from when it is done, or one slow frame would be the last.
      if (paint(group, dt)) group.until = Math.max(group.until, performance.now() + 100);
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
      if (!isNews(attributeName) || (target as Element).hasAttribute?.('data-_skeu-canvas')) continue;
      const nodes = [...addedNodes, ...removedNodes];
      if (nodes.length && nodes.every(node => node instanceof Element && node.hasAttribute('data-_skeu-canvas'))) continue;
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
    const el = (event.target as Element).closest?.<HTMLElement>('[data-_skeu-scene="layer"]');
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
  if (sources.some(({followsTouch}) => followsTouch)) {
    followStrokes(document, target => {
      const el = target.closest<HTMLElement>('[data-_skeu-scene="layer"]:not([data-_skeu-region])');
      return el && groupOf(el)?.source.followsTouch ? el : null;
    }, mark => {
      marks = [...marks.slice(-15), mark];
      follow(120, groupOf(mark.el));
    }, signal);
  }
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
    /** Looks through every element again: what one lies on has changed. */
    rescan() {
      for (const {layers} of groups) for (const layer of layers.values()) layer.needsScan = true;
      follow();
    },
    stop,
    /** Looks again at what there is to draw. */
    follow: () => follow(),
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

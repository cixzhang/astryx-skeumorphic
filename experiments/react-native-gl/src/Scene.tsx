/**
 * Draws a web look behind Astryx's React Native components, with the look's own
 * WebGL code. The web scene finds parts by watching the page. Here each part
 * says what it is, through `Part`, and the scene asks where it is.
 */
import {createKit} from 'astryx-skeuomorphic/scene';
import type {Look} from 'astryx-skeuomorphic';
import {GLView, type ExpoWebGLRenderingContext} from 'expo-gl';
import React, {createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {Animated, PixelRatio, Platform, Text, View, type GestureResponderEvent, type HostInstance, type ViewStyle} from 'react-native';
import {emptyDiagnostics, fpsOf, glInfo, wrapGl, type GlDiagnostics} from './diagnostics';
import type {Skin} from './looks';

/** Writes what the canvas is on the screen, for a run nobody can touch. */
const isProbe = process.env.EXPO_PUBLIC_PROBE === '1';
/** One line in the device's log. A release build keeps errors only. */
const mark = (what: string) => {
  if (isProbe) console.error(`SKEU ${(performance.now() / 1000).toFixed(2)} ${what}`);
};

type Kind = 'sheet' | 'well' | 'fill' | 'key' | 'knob';
interface Box {x: number; y: number; width: number; height: number}
interface Piece {
  kind: Kind;
  /** The name the web scene gives it, such as `button`. */
  target: string;
  variant?: string;
  isOn?: boolean;
  /** Where it is in the box that `Part` wraps. All of it when left out. */
  place?: (box: Box) => Box;
  radius?: number;
}
interface Tracked {id: number; view: {current: HostInstance | null}; pieces: readonly Piece[]; depth: number; parent: number; isDown: boolean; sink: Animated.Value}
interface Scene {parts: Map<number, Tracked>; wake: () => void}

const SceneContext = createContext<Scene | null>(null);
const ParentContext = createContext({id: -1, depth: 0});
let nextId = 1;

/** Tells the scene that what is inside is one of its parts. */
export function Part({children, style, ...piece}: Omit<Piece, 'kind' | 'target'> & {
  kind: Kind; target: string; children: React.ReactNode; style?: ViewStyle; extra?: readonly Piece[];
}) {
  const scene = useContext(SceneContext)!;
  const parent = useContext(ParentContext);
  const view = useRef<HostInstance>(null);
  const id = useMemo(() => nextId++, []);
  const sink = useMemo(() => new Animated.Value(0), []);
  const {extra = [], ...own} = piece;
  useLayoutEffect(() => {
    // The same record for as long as it is mounted: what a look moves is reached through it.
    const part = scene.parts.get(id) ?? {id, view, isDown: false, sink} as Tracked;
    scene.parts.set(id, Object.assign(part, {pieces: [own, ...extra], depth: parent.depth, parent: parent.id}));
    scene.wake();
  });
  useEffect(() => () => {
    scene.parts.delete(id);
    scene.wake();
  }, [scene, id]);
  const press = (isDown: boolean) => () => {
    const part = scene.parts.get(id);
    if (part) part.isDown = isDown;
    scene.wake();
  };
  const here = useMemo(() => ({id, depth: parent.depth + 1}), [id, parent.depth]);
  const isKey = piece.kind === 'key';
  return (
    <ParentContext.Provider value={here}>
      <View ref={view} style={style} collapsable={false} onLayout={scene.wake}
        onTouchStart={isKey ? press(true) : undefined} onTouchEnd={isKey ? press(false) : undefined}
        onTouchCancel={isKey ? press(false) : undefined}>
        <Animated.View style={{transform: [{translateY: sink}]}}>{children}</Animated.View>
      </View>
    </ParentContext.Provider>
  );
}

const boxOf = (view: HostInstance | null): Box | null => {
  // React Native's elements have had this since the New Architecture, and answer at once.
  const box = (view as unknown as {getBoundingClientRect?: () => Box} | null)?.getBoundingClientRect?.();
  // Copied, as what it gives has getters only.
  return box && box.width > 0 ? {x: box.x, y: box.y, width: box.width, height: box.height} : null;
};
const ease = (from: number, to: number, dt: number, seconds: number) => {
  const next = to + (from - to) * Math.exp(-dt / seconds);
  return Math.abs(next - to) < 0.004 ? to : next;
};

/** The little of an element that these looks ask about. What a look moves on the web, it moves here. */
const stand = (piece: Piece, part?: Tracked) => {
  const attributes: Record<string, string> = {
    ...(piece.variant && {'data-variant': piece.variant}), ...(piece.isOn && {'data-checked': 'true', 'data-selected': 'true'}),
  };
  const matches = (selector: string) => selector.split(',').some(one => {
    if (one === ':active') return part?.isDown ?? false;
    const [, name, value] = /^\[([\w-]+)(?:="(.*)")?\]$/.exec(one.trim()) ?? [];
    return !!name && name in attributes && (value === undefined || attributes[name] === value);
  });
  return {
    className: '',
    dataset: {variant: piece.variant},
    getAttribute: (name: string) => attributes[name] ?? null,
    hasAttribute: (name: string) => name in attributes,
    matches, closest: () => null, querySelector: () => null, querySelectorAll: () => [], contains: () => false,
    getBoundingClientRect: () => ({left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0}),
    style: {
      set translate(value: string) {
        part?.sink.setValue(parseFloat(value.split(' ')[1]) || 0);
      },
      removeProperty: (name: string) => {
        if (name === 'translate') part?.sink.setValue(0);
      },
    },
  };
};

/** Lay this in the scrolling content, so that a scroll moves the drawing with it and nothing has to be drawn again. */
export function Scene({name, look, skin, isDark, reducesMotion = false, onProbe, children, style}: {
  /** A new name gets a new canvas. */
  name: string; look: Look; skin: Skin; isDark: boolean; reducesMotion?: boolean; onProbe?: () => void; children: React.ReactNode; style?: ViewStyle;
}) {
  const root = useRef<HostInstance>(null);
  const now = useRef({skin, isDark, reducesMotion});
  now.current = {skin, isDark, reducesMotion};
  const wakeRef = useRef(() => {});
  const strokes = useRef<{x0: number; y0: number; x1: number; y1: number; isHeld: boolean}[]>([]);
  const finger = useRef<{x: number; y: number} | null>(null);
  const taps = useRef<{x: number; y: number; at: number}[]>([]);
  const scene = useMemo<Scene>(() => ({parts: new Map(), wake: () => wakeRef.current()}), []);
  const clock = useRef(0);
  const stop = useRef(() => {});
  const [said, setSaid] = useState('');
  // On-screen diagnostics: a device run must say why it is blank, not just be blank.
  const [diag, setDiag] = useState<GlDiagnostics>(emptyDiagnostics);
  const diagRef = useRef(diag);
  const frameTimes = useRef<number[]>([]);
  const lastReport = useRef(0);
  const updateDiag = (patch: Partial<GlDiagnostics>) => {
    diagRef.current = {...diagRef.current, ...patch};
    setDiag(diagRef.current);
  };
  const reportError = (message: string) => {
    console.error('[gl]', message);
    if (diagRef.current.errors.includes(message) || diagRef.current.errors.length >= 8) return;
    updateDiag({errors: [...diagRef.current.errors, message]});
  };
  useEffect(() => () => stop.current(), [look]);
  useEffect(() => scene.wake());

  /** A canvas that fails is only see-through, so whatever goes wrong is written on the screen. */
  const guard = (what: string, run: () => void) => {
    try {
      run();
    } catch (error) {
      stop.current();
      setSaid(`${name} could not ${what}: ${error instanceof Error ? error.message : String(error)}`);
      console.error(error);
    }
  };
  const start = (gl: ExpoWebGLRenderingContext) => guard('start', () => {
    mark(`${name}: has a canvas`);
    setSaid('');
    diagRef.current = {...emptyDiagnostics(), info: glInfo(gl)};
    setDiag(diagRef.current);
    frameTimes.current = [];
    const recorded = `${gl.drawingBufferWidth}x${gl.drawingBufferHeight}`;
    const wrapped = wrapGl(gl, reportError, kind =>
      updateDiag(kind === 'shader'
        ? {shaders: diagRef.current.shaders + 1}
        : {programs: diagRef.current.programs + 1}));
    const kit = createKit(wrapped as unknown as WebGL2RenderingContext);
    if (isProbe) {
      const {program} = kit;
      Object.assign(kit, {program: (fragment: string) => {
        const from = performance.now(), made = program(fragment);
        mark(`${name}: a shader of ${fragment.length} letters took ${Math.round(performance.now() - from)} ms`);
        return made;
      }});
    }
    mark(`${name}: kit is ready`);
    const drawer = look.draw(kit);
    mark(`${name}: look is ready`);
    const eased = new Map<string, {press: number; on: number; el: ReturnType<typeof stand>; key: string}>();
    let raf = 0, last = 0, until = 0, frames = 0, misses = 0;
    const tick = (at: number) => guard('draw', () => {
      raf = 0;
      const page = boxOf(root.current);
      if (!page) {
        if (++misses > 300) throw new Error('its view has no size');
        raf = requestAnimationFrame(tick);
        return;
      }
      if (Platform.OS !== 'web') {
        // expo-gl notes the size once, as it makes the context: before the layout is done, and never again.
        const [width, height] = [page.width, page.height].map(length => PixelRatio.getPixelSizeForLayoutSize(length));
        if (gl.drawingBufferWidth !== width || gl.drawingBufferHeight !== height) {
          Object.assign(gl, {drawingBufferWidth: width, drawingBufferHeight: height});
        }
      }
      const {skin: colors, isDark: dark, reducesMotion: still} = now.current;
      const dt = Math.min(0.05, Math.max(0.001, (at - last) / 1000));
      last = at;
      if (!still) clock.current += dt;
      const time = clock.current;
      let isMoving = false;
      const shapes: Record<string, unknown>[] = [];
      const first = new Map<number, Record<string, unknown>>();
      for (const part of [...scene.parts.values()].sort((a, b) => a.depth - b.depth || a.id - b.id)) {
        const outer = boxOf(part.view.current);
        if (!outer) continue;
        part.pieces.forEach((piece, i) => {
          const box = piece.place?.(outer) ?? outer;
          const key = `${part.id}/${i}`, sort = `${piece.variant}/${piece.isOn}`;
          const said = colors.parts;
          const name = piece.target + (piece.variant ? `/${piece.variant}` : '');
          const {color, radius} = (piece.isOn && said[`${name}/on`]) || said[name] || {color: colors.ground, radius: 8};
          const goal = Number(part.isDown && piece.kind === 'key');
          const state = eased.get(key) ?? {press: goal, on: Number(!!piece.isOn), el: stand(piece, part), key: sort};
          if (state.key !== sort) Object.assign(state, {el: stand(piece, part), key: sort});
          state.press = still ? goal : ease(state.press, goal, dt, goal ? 0.035 : 0.08);
          state.on = still ? Number(!!piece.isOn) : ease(state.on, Number(!!piece.isOn), dt, 0.08);
          eased.set(key, state);
          if (state.press !== goal || state.on !== Number(!!piece.isOn)) isMoving = true;
          const r = Math.min(piece.radius ?? radius, box.height / 2, box.width / 2);
          const shape = {
            id: part.id * 8 + i, el: state.el, kind: piece.kind, target: piece.target,
            parent: i ? first.get(part.id) : first.get(part.parent) ?? null,
            x: box.x - page.x, y: box.y - page.y, width: box.width, height: box.height, place: [page.x, page.y],
            radii: [r, r, r, r], color, press: state.press, hover: 0, focus: 0, on: state.on, opacity: 1,
            isDisabled: false, busy: 0, rounds: 0,
          };
          if (!i) first.set(part.id, shape);
          shapes.push(shape);
        });
      }
      const drawStarted = performance.now();
      const more = drawer.draw({
        isPage: true, place: [page.x, page.y], windowWidth: page.width, windowHeight: page.height,
        words: () => [], shapes: shapes as never,
        roots: [{el: stand({kind: 'sheet', target: 'page'}) as never, x: 0, y: 0, width: page.width, height: page.height}],
        view: {x: 0, y: 0, width: page.width, height: page.height}, sceneWidth: page.width, sceneHeight: page.height,
        dpr: gl.drawingBufferWidth / page.width, time, dt, pointer: null, taps: taps.current.map(tap => ({...tap, age: time - tap.at})), strokes: strokes.current,
        isDark: dark, canKeep: false, reducesMotion: still, ground: colors.ground as never,
        token: name => (colors.tokens[name] ?? colors.ground) as never,
      });
      const drawMs = Math.round((performance.now() - drawStarted) * 10) / 10;
      frameTimes.current = [...frameTimes.current.filter(t => at - t <= 1000), at];
      diagRef.current = {...diagRef.current, frames: diagRef.current.frames + 1};
      if (at - lastReport.current >= 500) {
        lastReport.current = at;
        updateDiag({fps: fpsOf(frameTimes.current), drawMs});
      }
      strokes.current = [];
      taps.current = taps.current.filter(tap => time - tap.at < 1);
      if (++frames <= 3) mark(`${name}: frame ${frames}, ${shapes.length} parts`);
      if (frames === 20) {
        // Asked once: each answer waits for the graphics thread.
        const pixel = new Uint8Array(4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.readPixels(gl.drawingBufferWidth >> 1, gl.drawingBufferHeight >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        const error = gl.getError();
        const facts = `${shapes.length} parts, canvas ${gl.drawingBufferWidth}x${gl.drawingBufferHeight} (expo-gl said ${recorded}), middle ${[...pixel]}, error ${error}, ${gl.getParameter(gl.RENDERER)}, ${gl.getParameter(gl.VERSION)}`;
        mark(`${name}: ${facts}`);
        if (isProbe) setSaid(`${name}: ${facts}`);
        onProbe?.();
        if (error || !pixel[3]) throw new Error(`nothing came out. ${facts}`);
      }
      gl.endFrameEXP();
      if (more || isMoving || at < until || frames < 20) raf = requestAnimationFrame(tick);
    });
    wakeRef.current = () => {
      until = performance.now() + 500;
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    stop.current = () => {
      cancelAnimationFrame(raf);
      wakeRef.current = () => {};
      drawer.dispose?.();
    };
    scene.wake();
  });

  /** Clouds part under a finger. */
  const follow = ({nativeEvent: {pageX, pageY}}: GestureResponderEvent) => {
    const page = boxOf(root.current);
    if (!page) return;
    const next = {x: pageX - page.x, y: pageY - page.y}, from = finger.current ?? next;
    if (!finger.current) taps.current.push({...next, at: clock.current});
    if (!look.followsTouch) return void (finger.current = next);
    strokes.current = [...strokes.current.slice(-15), {x0: from.x, y0: from.y, x1: next.x, y1: next.y, isHeld: true}];
    finger.current = next;
    scene.wake();
  };
  const lift = () => (finger.current = null);
  return (
    <SceneContext.Provider value={scene}>
      <View ref={root} collapsable={false} style={style} onLayout={scene.wake}
        onTouchStart={follow} onTouchMove={follow} onTouchEnd={lift} onTouchCancel={lift}>
        <GLView key={name} msaaSamples={0} onContextCreate={start} pointerEvents="none"
          style={{position: 'absolute', top: 0, left: 0, right: 0, bottom: 0}} />
        {children}
        {!!said && <Text selectable style={{fontSize: 12, padding: 8, color: '#fff', backgroundColor: '#a1001a'}}>{said}</Text>}
        <View testID="gl-diagnostics" pointerEvents="none"
          style={{position: 'absolute', top: 8, left: 12, right: 12, zIndex: 10,
            backgroundColor: 'rgba(0,0,0,0.72)', borderRadius: 8, paddingVertical: 6, paddingHorizontal: 8}}>
          <Text style={{color: '#ffffff', fontSize: 11, lineHeight: 15,
            fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace'}}>
            {`GL ${diag.info}\n${diag.fps ?? '—'} fps · draw ${diag.drawMs ?? '—'} ms · ${diag.frames} frames · ${diag.shaders} shaders · ${diag.programs} programs${diag.errors.length ? '' : ' · no GL errors'}`}
          </Text>
          {diag.errors.map((error, i) => (
            <Text key={i} style={{color: '#ffb4a2', fontSize: 11, lineHeight: 15,
              fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace'}}>{error}</Text>
          ))}
        </View>
      </View>
    </SceneContext.Provider>
  );
}

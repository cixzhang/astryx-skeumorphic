import {useLayoutEffect, useRef} from 'react';
import {createKit} from '../../scene/kit.ts';
import {LIT, LIT_CSS, parseColor} from '../../scene/tracker.ts';
import type {PartInput, PartMaterial} from './contract.ts';
import {paperParts} from './paper.ts';

declare const __PLUS__: '' | 'plus' | 'place';

/** One WebGL context draws every part; each part keeps the picture. */
let shared: {canvas: HTMLCanvasElement; material: PartMaterial} | null | undefined;
function getShared() {
  if (shared !== undefined) return shared;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', {alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true});
  if (!gl) return (shared = null);
  const style = document.createElement('style');
  style.textContent = `${LIT_CSS}\n[data-part] { position: relative; isolation: isolate; overflow-clip-margin: 14px; }\n[data-part] > canvas[data-layer] { position: absolute; z-index: -1; pointer-events: none; max-width: none; }`;
  document.head.append(style);
  return (shared = {canvas, material: paperParts(createKit(gl))});
}

/** Counted for the write-up, and read by its measurements. */
const stats = ((globalThis as any).partStats = {draws: 0, ms: 0, parts: 0});

/** Puts the material's layer behind what `ref` holds, and keeps it current. */
export function usePartLayer(role: PartInput['role'] | null) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const host = getShared();
    if (!el || !role || !host) return;
    const {canvas, material} = host;
    const layer = document.createElement('canvas');
    layer.dataset.layer = '';
    layer.setAttribute('aria-hidden', 'true');
    el.append(layer);
    el.setAttribute('data-part', '');
    stats.parts++;
    const context = layer.getContext('2d')!;
    const now = {press: 0, hover: 0, on: 0};
    let fill: PartInput['fill'] | null = null;
    let [frame, last] = [0, 0];

    const readFill = () => {
      // The component would pass this. On the web it has to be uncovered.
      const transition = el.style.transition;
      el.style.transition = 'none';
      el.removeAttribute(LIT);
      const style = getComputedStyle(el);
      if (role === 'sheet') fill = parseColor(style.backgroundColor);
      el.setAttribute(LIT, role);
      if (role === 'key') fill = parseColor(getComputedStyle(el).columnRuleColor);
      void getComputedStyle(el).backgroundColor;
      el.style.transition = transition;
    };

    const draw = () => {
      const began = performance.now();
      const dt = Math.min(0.05, (began - last) / 1000);
      last = began;
      if (!fill) readFill();
      const [width, height] = [el.offsetWidth, el.offsetHeight];
      if (!width || !height) return;
      const isDisabled = el.matches(':disabled,[aria-disabled="true"]');
      let isMoving = false;
      const ease = (name: keyof typeof now, goal: number, seconds: number) => {
        const next = now[name] + (goal - now[name]) * (1 - Math.exp(-dt / seconds));
        now[name] = Math.abs(next - goal) < 0.002 ? goal : next;
        if (now[name] !== goal) isMoving = true;
      };
      ease('press', Number(!isDisabled && role === 'key' && el.matches(':active')), 0.035);
      ease('hover', Number(!isDisabled && el.matches(':hover')), 0.08);
      const style = getComputedStyle(el);
      const limit = Math.min(width, height) / 2;
      const corners = [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius]
        .map(r => Math.min(limit, parseFloat(r))) as [number, number, number, number];
      const input: PartInput = {role, width, height, radius: Math.max(...corners), fill: fill!, isDark: style.colorScheme.includes('dark') && !style.colorScheme.includes('light'), press: now.press, on: 0, isDisabled};
      if (__PLUS__) input.extra = {corners, hover: now.hover};
      if (__PLUS__ === 'place') {
        const page = document.querySelector('.astryx-app-shell')!.getBoundingClientRect();
        const box = el.getBoundingClientRect();
        input.extra!.place = {x: box.left - page.left, y: box.top - page.top, pageWidth: page.width};
      }
      const dpr = devicePixelRatio;
      const {margin} = material;
      const [w, h] = [Math.round((width + 2 * margin) * dpr), Math.round((height + 2 * margin) * dpr)];
      if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, {width: w, height: h});
      material.draw(input, dpr);
      if (layer.width !== w || layer.height !== h) {
        Object.assign(layer, {width: w, height: h});
        // The absolute box starts inside the border.
        Object.assign(layer.style, {left: `${-margin - el.clientLeft}px`, top: `${-margin - el.clientTop}px`, width: `${w / dpr}px`, height: `${h / dpr}px`});
      }
      context.globalCompositeOperation = 'copy';
      context.drawImage(canvas, 0, 0);
      stats.draws++;
      stats.ms += performance.now() - began;
      if (isMoving) request();
    };
    const request = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => ((frame = 0), draw()));
    };
    draw();

    const size = new ResizeObserver(request);
    size.observe(el);
    const look = new MutationObserver(() => ((fill = null), request()));
    look.observe(el, {attributes: true, attributeFilter: ['class', 'data-variant', 'disabled', 'aria-disabled']});
    look.observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme', 'style', 'class']});
    const EVENTS = ['pointerdown', 'pointerup', 'pointercancel', 'pointerenter', 'pointerleave', 'keydown', 'keyup', 'blur'];
    const wake = () => {
      last = performance.now();
      request();
    };
    EVENTS.forEach(name => el.addEventListener(name, wake));
    addEventListener('pointerup', wake);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      look.disconnect();
      EVENTS.forEach(name => el.removeEventListener(name, wake));
      removeEventListener('pointerup', wake);
      layer.remove();
      el.removeAttribute(LIT);
      el.removeAttribute('data-part');
      stats.parts--;
    };
  }, [role]);
  return ref;
}

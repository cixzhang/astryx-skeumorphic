'use client';

import {useEffect, useRef, type CSSProperties, type ReactNode} from 'react';
import {createStage} from './stage.js';
import {LIT_CSS} from './tracker.js';
import type {Material, Part} from './types.js';

export interface SkeuSceneProps {
  /** What the page and its parts are made of. Keep it a module constant. */
  material: Material;
  /**
   * Parts to draw besides the usual ones, for a material that has a look for
   * them. Keep it a module constant too.
   */
  extraParts?: readonly Part[];
  /** Space inside the scene's edge. The ground is drawn behind it. */
  padding?: CSSProperties['padding'];
  children: ReactNode;
}

/**
 * Draws the Astryx parts inside it with WebGL, on one canvas behind them.
 * The components stay as they are: text, focus, layout and events are theirs.
 * With no WebGL2, or for a reader who asks for more contrast or forced
 * colours, it does nothing and the theme's CSS look shows.
 */
export function SkeuScene({material, extraParts, padding, children}: SkeuSceneProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => createStage(root.current!, canvas.current!, material, extraParts), [material, extraParts]);
  return (
    <div
      ref={root}
      data-skeu-scene=""
      style={{position: 'relative', isolation: 'isolate', minHeight: '100%', boxSizing: 'border-box', padding}}>
      <style>{LIT_CSS}</style>
      <canvas
        ref={canvas}
        aria-hidden="true"
        style={{position: 'absolute', left: 0, top: 0, zIndex: -1, pointerEvents: 'none', display: 'none'}}
      />
      {children}
    </div>
  );
}

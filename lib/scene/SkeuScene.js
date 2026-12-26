'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef } from 'react';
import { createStage } from './stage.js';
import { LIT_CSS } from './tracker.js';
/**
 * Draws the Astryx parts inside it with WebGL, on one canvas behind them.
 * The components stay as they are: text, focus, layout and events are theirs.
 * With no WebGL2, or for a reader who asks for more contrast or forced
 * colours, it does nothing and the theme's CSS look shows.
 */
export function SkeuScene({ material, extraParts, padding, children }) {
    const root = useRef(null);
    const canvas = useRef(null);
    useEffect(() => createStage(root.current, canvas.current, material, extraParts), [material, extraParts]);
    return (_jsxs("div", { ref: root, "data-skeu-scene": "", style: { position: 'relative', isolation: 'isolate', minHeight: '100%', boxSizing: 'border-box', padding }, children: [_jsx("style", { children: LIT_CSS }), _jsx("canvas", { ref: canvas, "aria-hidden": "true", style: { position: 'absolute', left: 0, top: 0, zIndex: -1, pointerEvents: 'none', display: 'none' } }), children] }));
}

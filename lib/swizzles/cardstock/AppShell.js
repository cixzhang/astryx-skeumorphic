import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AppShell as CoreAppShell } from '@astryxdesign/core/AppShell';
import { SkeuScene } from 'astryx-skeumorphic/scene';
import { paper } from './material.js';
import { PRESS, STATIONERY_CSS } from './stationery.js';
/** Presses the letters it filters into the paper. */
function Press({ id }) {
    return (_jsxs("filter", { id: id, x: "-3%", y: "-15%", width: "106%", height: "140%", colorInterpolationFilters: "sRGB", children: [_jsx("feOffset", { in: "SourceAlpha", dx: "1.3", dy: "1.9" }), _jsx("feGaussianBlur", { stdDeviation: "0.8", result: "low" }), _jsx("feFlood", { className: `${PRESS}-crease` }), _jsx("feComposite", { in2: "low", operator: "in", result: "crease" }), _jsx("feOffset", { in: "SourceAlpha", dx: "0.8", dy: "1.2" }), _jsx("feGaussianBlur", { stdDeviation: "0.3", result: "next" }), _jsx("feFlood", { className: `${PRESS}-lip` }), _jsx("feComposite", { in2: "next", operator: "in", result: "lip" }), _jsx("feOffset", { in: "SourceAlpha", dx: "0.5", dy: "0.7" }), _jsx("feGaussianBlur", { stdDeviation: "0.35", result: "lit" }), _jsx("feComposite", { in: "SourceAlpha", in2: "lit", operator: "out", result: "under" }), _jsx("feFlood", { className: `${id}-shade` }), _jsx("feComposite", { in2: "under", operator: "in", result: "shade" }), _jsxs("feMerge", { children: [_jsx("feMergeNode", { in: "crease" }), _jsx("feMergeNode", { in: "lip" }), _jsx("feMergeNode", { in: "SourceGraphic" }), _jsx("feMergeNode", { in: "shade" })] })] }));
}
/** Core's AppShell, with its main area drawn as an album page in daylight. */
export function AppShell({ contentPadding = 0, children, ...props }) {
    return (_jsxs(CoreAppShell, { ...props, contentPadding: 0, children: [_jsx("style", { children: STATIONERY_CSS }), _jsxs("svg", { "aria-hidden": "true", width: "0", height: "0", style: { position: 'absolute' }, children: [_jsx(Press, { id: PRESS }), _jsx(Press, { id: `${PRESS}-small` })] }), _jsx(SkeuScene, { material: paper, padding: `calc(var(--spacing-1) * ${contentPadding})`, children: children })] }));
}
AppShell.displayName = CoreAppShell.displayName;

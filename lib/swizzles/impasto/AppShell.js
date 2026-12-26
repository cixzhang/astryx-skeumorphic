import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AppShell as CoreAppShell } from '@astryxdesign/core/AppShell';
import { SkeuScene } from 'astryx-skeuomorphic/scene';
import { oil } from './material.js';
import { EXTRA_PARTS, SCENE_CSS } from './parts.js';
/** Core's AppShell, with its main area painted in oil on canvas. */
export function AppShell({ contentPadding = 0, children, ...props }) {
    return (_jsxs(CoreAppShell, { ...props, contentPadding: 0, children: [_jsx("style", { children: SCENE_CSS }), _jsx(SkeuScene, { material: oil, extraParts: EXTRA_PARTS, padding: `calc(var(--spacing-1) * ${contentPadding})`, children: children })] }));
}
AppShell.displayName = CoreAppShell.displayName;

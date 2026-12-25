import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AppShell as CoreAppShell } from '@astryxdesign/core/AppShell';
import { SkeuScene } from 'astryx-skeumorphic/scene';
import { paper } from './material.js';
import { STATIONERY_CSS } from './stationery.js';
/** Core's AppShell, with its main area drawn as an album page in daylight. */
export function AppShell({ contentPadding = 0, children, ...props }) {
    return (_jsxs(CoreAppShell, { ...props, contentPadding: 0, children: [_jsx("style", { children: STATIONERY_CSS }), _jsx(SkeuScene, { material: paper, padding: `calc(var(--spacing-1) * ${contentPadding})`, children: children })] }));
}
AppShell.displayName = CoreAppShell.displayName;

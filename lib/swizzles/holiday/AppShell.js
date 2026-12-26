import { jsx as _jsx } from "react/jsx-runtime";
import { AppShell as CoreAppShell } from '@astryxdesign/core/AppShell';
import { SkeuScene } from 'astryx-skeumorphic/scene';
import { gifts } from './material.js';
/** Core's AppShell, with its main area drawn as wrapped gifts, in snow or by lamplight. */
export function AppShell({ contentPadding = 0, children, ...props }) {
    return (_jsx(CoreAppShell, { ...props, contentPadding: 0, children: _jsx(SkeuScene, { material: gifts, padding: `calc(var(--spacing-1) * ${contentPadding})`, children: children }) }));
}
AppShell.displayName = CoreAppShell.displayName;

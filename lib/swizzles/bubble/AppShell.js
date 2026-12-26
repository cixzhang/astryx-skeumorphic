import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AppShell as CoreAppShell } from '@astryxdesign/core/AppShell';
import { SkeuScene } from 'astryx-skeumorphic/scene';
import { soapFilm } from './material.js';
/**
 * With `height="auto"` the page may be taller than what is on it, and Core cuts
 * the main area off where its content ends. Let the pool run on to the bottom.
 */
const POOL_CSS = '.astryx-layout-content:has(> [data-skeu-scene]) { overflow: visible !important; }';
/** Core's AppShell, with its main area drawn as bubbles on still water. */
export function AppShell({ contentPadding = 0, children, ...props }) {
    return (_jsxs(CoreAppShell, { ...props, contentPadding: 0, children: [props.height === 'auto' && _jsx("style", { children: POOL_CSS }), _jsx(SkeuScene, { material: soapFilm, padding: `calc(var(--spacing-1) * ${contentPadding})`, children: children })] }));
}
AppShell.displayName = CoreAppShell.displayName;

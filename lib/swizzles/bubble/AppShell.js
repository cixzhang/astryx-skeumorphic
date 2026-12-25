import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AppShell as CoreAppShell } from '@astryxdesign/core/AppShell';
import { SkeuScene } from 'astryx-skeumorphic/scene';
import { soapFilm } from './material.js';
/**
 * With `height="auto"` the page may be taller than what is on it, and Core cuts
 * the main area off where its content ends. Let the pool run on to the bottom.
 */
const POOL_CSS = '.astryx-layout-content:has(> [data-skeu-scene]) { overflow: visible !important; }';
/**
 * The scene clears the paint of each part it draws. That must happen at once:
 * eased, the plain CSS look fades out over the drawing after every change.
 */
const LIT_CSS = `
[data-skeu-lit]:is([data-skeu-lit=well], .astryx-slider-thumb) { transition: none !important; }
[data-skeu-lit]:is(.astryx-button, .astryx-toggle-button) { transition-property: scale, outline-color, outline-offset, color, opacity !important; }
[data-skeu-lit]:is(.astryx-selectable-card, .astryx-clickable-card) { transition-property: transform !important; }`;
/** Core's AppShell, with its main area drawn as bubbles on still water. */
export function AppShell({ contentPadding = 0, children, ...props }) {
    return (_jsxs(CoreAppShell, { ...props, contentPadding: 0, children: [props.height === 'auto' && _jsx("style", { children: POOL_CSS }), _jsx("style", { children: LIT_CSS }), _jsx(SkeuScene, { material: soapFilm, padding: `calc(var(--spacing-1) * ${contentPadding})`, children: children })] }));
}
AppShell.displayName = CoreAppShell.displayName;

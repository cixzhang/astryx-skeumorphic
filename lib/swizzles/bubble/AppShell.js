import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AppShell as CoreAppShell } from '@astryxdesign/core/AppShell';
import { SkeuScene } from 'astryx-skeuomorphic/scene';
import { soapFilm } from './material.js';
/**
 * With `height="auto"` the page may be taller than what is on it, and Core cuts
 * the main area off where its content ends. Let the pool run on to the bottom.
 */
const POOL_CSS = '.astryx-layout-content:has(> [data-skeu-scene]) { overflow: visible !important; }';
/** Messages are bubbles, written in a dimple, and steps fill up with liquid. */
const EXTRA_PARTS = [
    ['.astryx-chat-message-bubble[data-variant="filled"]', 'chat-message-bubble', 'key'],
    ['.astryx-chat-composer > [data-astryx-field-frame]', 'chat-composer', 'well'],
    ['.astryx-stepper[data-orientation="horizontal"] .astryx-step-bar', 'step-bar', 'well'],
];
/** The scene draws how full a step is; it reads that from this hidden box. */
const STEP_CSS = '.astryx-step-bar[data-skeu-lit]::before { visibility: hidden !important; }';
/** A day you choose starts squashed and springs back. Themes cannot hold keyframes. */
const BLOW_CSS = '@keyframes skeu-blow { from { scale: var(--skeu-squash-small, 1 1); } }';
/** Core's AppShell, with its main area drawn as bubbles on still water. */
export function AppShell({ contentPadding = 0, children, ...props }) {
    return (_jsxs(CoreAppShell, { ...props, contentPadding: 0, children: [props.height === 'auto' && _jsx("style", { children: POOL_CSS }), _jsx("style", { children: STEP_CSS + BLOW_CSS }), _jsx(SkeuScene, { material: soapFilm, extraParts: EXTRA_PARTS, padding: `calc(var(--spacing-1) * ${contentPadding})`, children: children })] }));
}
AppShell.displayName = CoreAppShell.displayName;

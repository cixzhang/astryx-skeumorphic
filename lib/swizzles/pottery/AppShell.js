import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AppShell as CoreAppShell } from '@astryxdesign/core/AppShell';
import { SkeuScene } from 'astryx-skeuomorphic/scene';
import { linglong } from './material.js';
/**
 * Messages are slips of porcelain, written in a hollow, and steps are lit.
 * The line under a row of tabs is a painted fret.
 */
const EXTRA_PARTS = [
    ['.astryx-chat-message-bubble[data-variant="filled"]', 'chat-message-bubble', 'sheet'],
    ['.astryx-chat-composer > [data-astryx-field-frame]', 'chat-composer', 'well'],
    ['.astryx-stepper[data-orientation="horizontal"] .astryx-step-bar', 'step-bar', 'well'],
    ['.astryx-tab-list', 'tab-list', 'sheet'],
    ['.astryx-tab-indicator', 'tab-indicator', 'key'],
];
/** The scene draws how full a step is; it reads that from this hidden box. */
const STEP_CSS = '.astryx-step-bar[data-skeu-lit]::before { visibility: hidden !important; }';
/** With forced colours the painted fret is a plain line. */
const FORCED_CSS = '@media (forced-colors: active) { .astryx-tab-indicator { background-image: none !important; height: 3px !important; } ' +
    '.astryx-tab-indicator[data-selected] { background: Highlight !important; } }';
/** With a page of automatic height, the table runs on to the bottom. */
const TABLE_CSS = '.astryx-layout-content:has(> [data-skeu-scene]) { overflow: visible !important; }';
/** Core's AppShell, with its main area drawn as pierced porcelain on a plain table. */
export function AppShell({ contentPadding = 0, children, ...props }) {
    return (_jsxs(CoreAppShell, { ...props, contentPadding: 0, children: [props.height === 'auto' && _jsx("style", { children: TABLE_CSS }), _jsx("style", { children: STEP_CSS + FORCED_CSS }), _jsx(SkeuScene, { material: linglong, extraParts: EXTRA_PARTS, padding: `calc(var(--spacing-1) * ${contentPadding})`, children: children })] }));
}
AppShell.displayName = CoreAppShell.displayName;

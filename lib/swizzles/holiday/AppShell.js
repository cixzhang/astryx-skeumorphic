'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useLayoutEffect } from 'react';
import { AppShell as CoreAppShell } from '@astryxdesign/core/AppShell';
import { SkeuScene } from 'astryx-skeuomorphic/scene';
import { FOIL_CSS, lightTitles } from './foil.js';
import { gifts } from './material.js';
/** Core's AppShell, with its main area drawn as wrapped gifts, in snow or by lamplight. */
export function AppShell({ contentPadding = 0, children, ...props }) {
    // Before the first paint, so the title does not change once the scene starts.
    useLayoutEffect(() => lightTitles(document, matchMedia('(prefers-reduced-motion: reduce)').matches), []);
    return (_jsxs(CoreAppShell, { ...props, contentPadding: 0, children: [_jsx("style", { children: FOIL_CSS }), _jsx(SkeuScene, { material: gifts, padding: `calc(var(--spacing-1) * ${contentPadding})`, children: children })] }));
}
AppShell.displayName = CoreAppShell.displayName;

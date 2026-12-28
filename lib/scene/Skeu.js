'use client';
import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useLayoutEffect, useRef } from 'react';
import { mountScene } from './attach.js';
import { mountNested } from './nested.js';
const MAIN = '.astryx-app-shell .astryx-layout-content[role="main"]';
/** An app with no shell is what it renders at its top: of several elements, the biggest. */
function findApp(root) {
    const tops = [];
    const collect = (el) => {
        for (const child of el.children) {
            if (!(child instanceof HTMLElement) || child.matches('dialog,[popover],[data-skeu],script,style'))
                continue;
            // It has no box to draw in, but what is in it may.
            if (getComputedStyle(child).display === 'contents')
                collect(child);
            else
                tops.push(child);
        }
    };
    collect(root);
    const area = (el) => el.offsetWidth * el.offsetHeight;
    return tops.sort((a, b) => area(b) - area(a)).slice(0, 1);
}
/** Before the first paint, and quiet on a server. */
const useBeforePaint = typeof document === 'undefined' ? useEffect : useLayoutEffect;
/**
 * Draws the app inside it with WebGL: the main area of its `AppShell`, or all
 * of an app that has none. Everything in it stays as it is, and a new look
 * changes only the drawing: nothing inside renders again or loses its state.
 */
export function Skeu({ look, looks, onStatus, children }) {
    const report = useRef(onStatus);
    useBeforePaint(() => {
        report.current = onStatus;
    });
    const wrapper = useRef(null);
    useBeforePaint(() => {
        const root = wrapper.current;
        if (!root || !look)
            return;
        const mounted = new Map();
        // A shell can come late, or be replaced by another.
        const sync = () => {
            const shells = [...root.querySelectorAll(MAIN)]
                // One inside another is part of what that one draws.
                .filter(main => main.closest('[data-skeu]') === root && !main.parentElement.closest(MAIN));
            const mains = new Set(shells.length ? shells : findApp(root));
            for (const [main, dispose] of mounted) {
                if (mains.has(main))
                    continue;
                dispose();
                mounted.delete(main);
            }
            for (const main of mains)
                if (!mounted.has(main))
                    mounted.set(main, mountScene(main, look, status => report.current?.(status)));
        };
        const changes = new MutationObserver(sync);
        changes.observe(root, { subtree: true, childList: true });
        sync();
        return () => {
            changes.disconnect();
            mounted.forEach(dispose => dispose());
        };
    }, [look]);
    useBeforePaint(() => {
        if (wrapper.current && looks)
            return mountNested(wrapper.current, looks, !!look);
    }, [looks, !look]);
    // It has no box, so the shell is laid out as if this were not here.
    return _jsx("div", { ref: wrapper, "data-skeu": "", style: { display: 'contents' }, children: children });
}

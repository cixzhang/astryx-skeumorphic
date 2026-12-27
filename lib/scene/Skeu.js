'use client';
import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useLayoutEffect, useRef } from 'react';
import { mountScene } from './attach.js';
import { mountNested } from './nested.js';
/** Before the first paint, and quiet on a server. */
const useBeforePaint = typeof document === 'undefined' ? useEffect : useLayoutEffect;
/**
 * Draws the Astryx app shell inside it with WebGL. Everything in it stays as it
 * is, `AppShell` included, and a new look changes only the drawing: nothing
 * inside renders again or loses its state.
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
            const mains = new Set([...root.querySelectorAll('.astryx-app-shell .astryx-layout-content[role="main"]')]
                .filter(main => main.closest('[data-skeu]') === root));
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

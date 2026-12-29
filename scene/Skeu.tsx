'use client';

import {useEffect, useLayoutEffect, useRef, type ReactNode} from 'react';
import {mountApp, type SkeuOptions} from './mountSkeu.js';
import {mountNested} from './nested.js';

/** Keep `looks` the same object from render to render. */
export interface SkeuProps extends SkeuOptions {
  children: ReactNode;
}

/** Before the first paint, and quiet on a server. */
const useBeforePaint = typeof document === 'undefined' ? useEffect : useLayoutEffect;

/**
 * Draws the app inside it with WebGL: the main area of its `AppShell`, or all
 * of an app that has none. Everything in it stays as it is, and a new look
 * changes only the drawing: nothing inside renders again or loses its state.
 */
export function Skeu({look, looks, onStatus, children}: SkeuProps) {
  const report = useRef(onStatus);
  useBeforePaint(() => {
    report.current = onStatus;
  });
  const wrapper = useRef<HTMLDivElement>(null);
  useBeforePaint(() => {
    if (wrapper.current && look) return mountApp(wrapper.current, look, status => report.current?.(status));
  }, [look]);
  // Apart, so that a new look for the page leaves these as they are.
  useBeforePaint(() => {
    if (wrapper.current && looks) return mountNested(wrapper.current, looks, !!look);
  }, [looks, !look]);
  // It has no box, so the shell is laid out as if this were not here.
  return <div ref={wrapper} data-skeu="" style={{display: 'contents'}}>{children}</div>;
}

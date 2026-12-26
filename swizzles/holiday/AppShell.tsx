'use client';

import {useLayoutEffect} from 'react';
import {AppShell as CoreAppShell, type AppShellProps} from '@astryxdesign/core/AppShell';
import {SkeuScene} from 'astryx-skeuomorphic/scene';
import {FOIL_CSS, lightTitles} from './foil.js';
import {gifts} from './material.js';

/** Core's AppShell, with its main area drawn as wrapped gifts, in snow or by lamplight. */
export function AppShell({contentPadding = 0, children, ...props}: AppShellProps) {
  // Before the first paint, so the title does not change once the scene starts.
  useLayoutEffect(() => lightTitles(document, matchMedia('(prefers-reduced-motion: reduce)').matches), []);
  return (
    <CoreAppShell {...props} contentPadding={0}>
      <style>{FOIL_CSS}</style>
      <SkeuScene material={gifts} padding={`calc(var(--spacing-1) * ${contentPadding})`}>
        {children}
      </SkeuScene>
    </CoreAppShell>
  );
}
AppShell.displayName = CoreAppShell.displayName;

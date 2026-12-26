import {AppShell as CoreAppShell, type AppShellProps} from '@astryxdesign/core/AppShell';
import {SkeuScene} from 'astryx-skeuomorphic/scene';
import {oil} from './material.js';
import {EXTRA_PARTS, SCENE_CSS} from './parts.js';

/** Core's AppShell, with its main area painted in oil on canvas. */
export function AppShell({contentPadding = 0, children, ...props}: AppShellProps) {
  return (
    <CoreAppShell {...props} contentPadding={0}>
      <style>{SCENE_CSS}</style>
      <SkeuScene material={oil} extraParts={EXTRA_PARTS} padding={`calc(var(--spacing-1) * ${contentPadding})`}>
        {children}
      </SkeuScene>
    </CoreAppShell>
  );
}
AppShell.displayName = CoreAppShell.displayName;

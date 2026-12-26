import {AppShell as CoreAppShell, type AppShellProps} from '@astryxdesign/core/AppShell';
import {SkeuScene} from 'astryx-skeuomorphic/scene';
import {frontPanel} from './material.js';

/** Core's AppShell, with its main area drawn as an amplifier's front panel. */
export function AppShell({contentPadding = 0, children, ...props}: AppShellProps) {
  return (
    <CoreAppShell {...props} contentPadding={0}>
      <SkeuScene material={frontPanel} padding={`calc(var(--spacing-1) * ${contentPadding})`}>
        {children}
      </SkeuScene>
    </CoreAppShell>
  );
}
AppShell.displayName = CoreAppShell.displayName;

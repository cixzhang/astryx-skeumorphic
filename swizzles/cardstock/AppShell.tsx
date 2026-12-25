import {AppShell as CoreAppShell, type AppShellProps} from '@astryxdesign/core/AppShell';
import {SkeuScene} from 'astryx-skeumorphic/scene';
import {paper} from './material.js';
import {STATIONERY_CSS} from './stationery.js';

/** Core's AppShell, with its main area drawn as an album page in daylight. */
export function AppShell({contentPadding = 0, children, ...props}: AppShellProps) {
  return (
    <CoreAppShell {...props} contentPadding={0}>
      <style>{STATIONERY_CSS}</style>
      <SkeuScene material={paper} padding={`calc(var(--spacing-1) * ${contentPadding})`}>
        {children}
      </SkeuScene>
    </CoreAppShell>
  );
}
AppShell.displayName = CoreAppShell.displayName;

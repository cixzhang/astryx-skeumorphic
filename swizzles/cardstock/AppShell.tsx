import {AppShell as CoreAppShell, type AppShellProps} from '@astryxdesign/core/AppShell';
import {SkeuScene} from 'astryx-skeumorphic/scene';
import {paper} from './material.js';
import {PRESS, STATIONERY_CSS} from './stationery.js';

/** Presses the letters it filters into the paper. */
function Press({id}: {id: string}) {
  return (
    <filter id={id} x="-3%" y="-15%" width="106%" height="140%" colorInterpolationFilters="sRGB">
      {/* Outside: a crease, then the lit lip that runs along the lower right. */}
      <feOffset in="SourceAlpha" dx="1.3" dy="1.9" />
      <feGaussianBlur stdDeviation="0.8" result="low" />
      <feFlood className={`${PRESS}-crease`} />
      <feComposite in2="low" operator="in" result="crease" />
      <feOffset in="SourceAlpha" dx="0.8" dy="1.2" />
      <feGaussianBlur stdDeviation="0.3" result="next" />
      <feFlood className={`${PRESS}-lip`} />
      <feComposite in2="next" operator="in" result="lip" />
      {/* Inside: what the upper left edges keep the light from. */}
      <feOffset in="SourceAlpha" dx="0.5" dy="0.7" />
      <feGaussianBlur stdDeviation="0.35" result="lit" />
      <feComposite in="SourceAlpha" in2="lit" operator="out" result="under" />
      <feFlood className={`${id}-shade`} />
      <feComposite in2="under" operator="in" result="shade" />
      <feMerge>
        <feMergeNode in="crease" />
        <feMergeNode in="lip" />
        <feMergeNode in="SourceGraphic" />
        <feMergeNode in="shade" />
      </feMerge>
    </filter>
  );
}

/** Core's AppShell, with its main area drawn as an album page in daylight. */
export function AppShell({contentPadding = 0, children, ...props}: AppShellProps) {
  return (
    <CoreAppShell {...props} contentPadding={0}>
      <style>{STATIONERY_CSS}</style>
      <svg aria-hidden="true" width="0" height="0" style={{position: 'absolute'}}>
        <Press id={PRESS} />
        <Press id={`${PRESS}-small`} />
      </svg>
      <SkeuScene material={paper} padding={`calc(var(--spacing-1) * ${contentPadding})`}>
        {children}
      </SkeuScene>
    </CoreAppShell>
  );
}
AppShell.displayName = CoreAppShell.displayName;

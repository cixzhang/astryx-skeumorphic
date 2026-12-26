import {AppShell as CoreAppShell, type AppShellProps} from '@astryxdesign/core/AppShell';
import {SkeuScene, type Part} from 'astryx-skeuomorphic/scene';
import {plastic} from './material.js';

/** Counters for people, chips for labels, slabs for messages. */
const EXTRA_PARTS: readonly Part[] = [
  ['.astryx-avatar', 'avatar', 'sheet'],
  ['.astryx-avatar-group-overflow', 'avatar', 'sheet'],
  ['.astryx-badge', 'chip', 'sheet'],
  ['.astryx-token', 'chip', 'sheet'],
  ['.astryx-chat-message-bubble[data-variant="filled"]', 'chat-message-bubble', 'sheet'],
  ['.astryx-chat-composer > [data-astryx-field-frame]', 'chat-composer', 'well'],
  ['.astryx-stepper[data-orientation="horizontal"] .astryx-step-bar', 'step-bar', 'well'],
];

const SCENE_CSS = `
/* With height="auto" the page may be taller than what is on it. */
.astryx-layout-content:has(> [data-skeu-scene]) { overflow: visible !important; }
/* The scene moves what it draws on springs; the theme's own travel stands in
   only where there is no scene. */

[data-skeu-lit='key'], [data-skeu-lit='sheet'] { transform: none !important; }
/* Read by the scene, drawn by it, and so not shown. */
.astryx-step-bar[data-skeu-lit]::before { visibility: hidden !important; }
[data-skeu-lit] .astryx-avatar-fallback { background: none !important; }
`;

/** Core's AppShell, with its main area drawn as moulded toys on a play mat. */
export function AppShell({contentPadding = 0, children, ...props}: AppShellProps) {
  return (
    <CoreAppShell {...props} contentPadding={0}>
      <style>{SCENE_CSS}</style>
      <SkeuScene material={plastic} extraParts={EXTRA_PARTS} padding={`calc(var(--spacing-1) * ${contentPadding})`}>
        {children}
      </SkeuScene>
    </CoreAppShell>
  );
}
AppShell.displayName = CoreAppShell.displayName;

import {AppShell as CoreAppShell, type AppShellProps} from '@astryxdesign/core/AppShell';
import {SkeuScene, type Part} from 'astryx-skeuomorphic/scene';
import {linglong} from './material.js';

/**
 * Messages are slips of porcelain, written in a hollow, and steps are lit.
 * The line under a row of tabs is a painted fret.
 */
const EXTRA_PARTS: readonly Part[] = [
  ['.astryx-chat-message-bubble[data-variant="filled"]', 'chat-message-bubble', 'sheet'],
  ['.astryx-chat-composer > [data-astryx-field-frame]', 'chat-composer', 'well'],
  ['.astryx-stepper[data-orientation="horizontal"] .astryx-step-bar', 'step-bar', 'well'],
  ['.astryx-tab-list', 'tab-list', 'sheet'],
  ['.astryx-tab-indicator', 'tab-indicator', 'key'],
];
/** The scene draws how full a step is; it reads that from this hidden box. */
const STEP_CSS = '.astryx-step-bar[data-skeu-lit]::before { visibility: hidden !important; }';
/** With forced colours the painted fret is a plain line. */
const FORCED_CSS =
  '@media (forced-colors: active) { .astryx-tab-indicator { background-image: none !important; height: 3px !important; } ' +
  '.astryx-tab-indicator[data-selected] { background: Highlight !important; } }';
/** With a page of automatic height, the table runs on to the bottom. */
const TABLE_CSS = '.astryx-layout-content:has(> [data-skeu-scene]) { overflow: visible !important; }';

/** Core's AppShell, with its main area drawn as pierced porcelain on a plain table. */
export function AppShell({contentPadding = 0, children, ...props}: AppShellProps) {
  return (
    <CoreAppShell {...props} contentPadding={0}>
      {props.height === 'auto' && <style>{TABLE_CSS}</style>}
      <style>{STEP_CSS + FORCED_CSS}</style>
      <SkeuScene material={linglong} extraParts={EXTRA_PARTS} padding={`calc(var(--spacing-1) * ${contentPadding})`}>
        {children}
      </SkeuScene>
    </CoreAppShell>
  );
}
AppShell.displayName = CoreAppShell.displayName;

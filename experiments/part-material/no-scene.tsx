import type {ReactNode} from 'react';

export * from '../../scene/index.ts';

/** Stands in for the page canvas, so Cardstock's AppShell keeps only its CSS. */
export function SkeuScene({children, padding}: {children: ReactNode; padding?: string}) {
  return <div style={{padding, minHeight: '100%', boxSizing: 'border-box'}}>{children}</div>;
}

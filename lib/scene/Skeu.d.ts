import { type ReactNode } from 'react';
import { type SkeuOptions } from './mountSkeu.js';
/** Keep `looks` the same object from render to render. */
export interface SkeuProps extends SkeuOptions {
    children: ReactNode;
}
/**
 * Draws the app inside it with WebGL: the main area of its `AppShell`, or all
 * of an app that has none. Everything in it stays as it is, and a new look
 * changes only the drawing: nothing inside renders again or loses its state.
 */
export declare function Skeu({ look, looks, onStatus, children }: SkeuProps): import("react").JSX.Element;

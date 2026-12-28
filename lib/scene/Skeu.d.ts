import { type ReactNode } from 'react';
import type { Look, SkeuStatus } from './types.js';
export interface SkeuProps {
    /**
     * What the page is drawn with. Give it the look that goes with the theme, and
     * change both together. With none, the page shows its theme's CSS.
     */
    look?: Look | null;
    /**
     * Looks for themes nested inside, each under its theme's name, such as
     * `{neon, pottery}`. They draw the cards and banners of those themes, all on
     * one more WebGL canvas. Nested themes of one name must share a mode. Keep the
     * object the same from render to render.
     */
    looks?: Readonly<Record<string, Look>>;
    /** Told when the page is drawn, or why it is not, and again when that changes. */
    onStatus?: (status: SkeuStatus) => void;
    children: ReactNode;
}
/**
 * Draws the app inside it with WebGL: the main area of its `AppShell`, or all
 * of an app that has none. Everything in it stays as it is, and a new look
 * changes only the drawing: nothing inside renders again or loses its state.
 */
export declare function Skeu({ look, looks, onStatus, children }: SkeuProps): import("react").JSX.Element;

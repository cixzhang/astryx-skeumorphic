import type { Kit } from './kit.js';
/** What a part is, physically. The same four roles as `physics.ts`. */
export type ShapeKind = 'sheet' | 'well' | 'fill' | 'key' | 'knob';
/** A selector, the name its shapes get, and what they are. */
export type Part = readonly [selector: string, target: string, kind: ShapeKind];
/**
 * What a part is made of: a theme's plain material, the one it picks out what
 * matters with, or that with light coming through it.
 */
export type ShapeMaterial = 'neutral' | 'accent' | 'light';
export type Rgba = readonly [number, number, number, number];
/** One real component on the page, measured this frame. */
export interface Shape {
    /** Stable for as long as the element is mounted. Use it to vary grain. */
    readonly id: number;
    readonly el: HTMLElement;
    readonly kind: ShapeKind;
    /** The Astryx target class without its prefix, such as `button` or `switch`. */
    readonly target: string;
    /** A main button is `accent`. An app says what its own parts are, with `data-skeu-material`. */
    readonly material: ShapeMaterial;
    /** How strong the light of a `light` part is, 1 unless the app says otherwise. */
    power: number;
    /** For a card, how far in from its edges the nearest words, picture or painted thing in it lies. No end to it for anything else. */
    room: number;
    /** The nearest shape this one sits on. */
    parent: Shape | null;
    /** CSS pixels from the scene's top left corner. */
    x: number;
    y: number;
    /** Where the scene it is in starts in the window. Several may lie side by side in one frame. */
    place: readonly [left: number, top: number];
    width: number;
    height: number;
    /** Top left, top right, bottom right, bottom left. */
    radii: [number, number, number, number];
    /** The colour the theme gave this part, sRGB from 0 to 1. */
    color: Rgba;
    /** 0 to 1, eased. `press` follows a held pointer and a latched toggle. */
    press: number;
    hover: number;
    focus: number;
    /** Checked, selected or pressed. */
    on: number;
    opacity: number;
    /** Something else keeps it from use. A button that is loading is not disabled. */
    isDisabled: boolean;
    /** 0 to 1, eased: how far a button is into loading. */
    busy: number;
    /** How many rounds it has been loading for. Under reduced motion it stands at half of one. */
    rounds: number;
}
export interface Stroke {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
    /** A finger, or a mouse with its button held. Otherwise a mouse passing over. */
    isHeld: boolean;
}
export interface Box {
    left: number;
    right: number;
    top: number;
    bottom: number;
}
/**
 * Everything a material needs to draw one frame. The scene alone sizes and places
 * its canvases, so what a material wants to know of the window or of the page
 * is here. `npm run check:pure` holds materials to that.
 */
export interface Frame {
    /** The page itself. False for what is drawn beside it: dialogs, menus, scrollers and cards of another theme. */
    isPage: boolean;
    /** Where the scene starts in the window. With several `roots`, where the first does: ask `shape.place` for the rest. */
    place: readonly [left: number, top: number];
    windowWidth: number;
    windowHeight: number;
    /** Where the words and charts that lie straight on the ground are, in scene pixels. None unless this is the page. */
    words: () => readonly Box[];
    /** In paint order: a parent always comes before what sits on it. */
    shapes: Shape[];
    /** The elements this frame draws, and where each starts in it: the page, or else dialogs, menus, cards and scrollers. */
    roots: {
        el: HTMLElement;
        x: number;
        y: number;
        width: number;
        height: number;
    }[];
    /** The part of the scene the canvas covers, in scene pixels. */
    view: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    /** Size of the whole scene, in CSS pixels. */
    sceneWidth: number;
    sceneHeight: number;
    dpr: number;
    /** Seconds. It stands still under reduced motion. */
    time: number;
    /** Seconds since the last frame, capped so a stall cannot fling a spring. */
    dt: number;
    /** Scene pixels, eased. Null until a mouse moves over the page. */
    pointer: {
        x: number;
        y: number;
    } | null;
    /** Recent presses, newest last, with their age in seconds. */
    taps: {
        x: number;
        y: number;
        age: number;
    }[];
    /** What fingers and a mouse have drawn over the page since the last frame, in scene pixels. None unless the look has `followsTouch`. */
    strokes: readonly Stroke[];
    isDark: boolean;
    /** The last picture is still up, so a draw that would repeat it may answer 'kept'. */
    canKeep: boolean;
    reducesMotion: boolean;
    /** The page colour the theme gave. */
    ground: Rgba;
    /** Reads a colour token such as `--color-accent`, resolved for this mode. */
    token: (name: string) => Rgba;
}
export interface Drawer {
    /**
     * Draws the whole frame. Return true to be called again next frame, for a
     * material that moves by itself; false to sleep until something changes. If
     * the frame says it can, a moving material may skip one and return 'kept'. The
     * canvas may hold another look's picture by then, so it is not copied.
     */
    draw: (frame: Frame) => boolean | 'kept';
    dispose?: () => void;
}
/**
 * Whether the page is drawn, and if not, why its CSS shows instead:
 * - `unsupported`: the browser has no WebGL 2, or has it turned off
 * - `failed`: the graphics driver would not build this look
 * - `lost`: the browser took the graphics away, and may give them back
 * - `contrast`: the reader asks for more contrast, or for their own colours
 */
export type SkeuStatus = 'drawn' | 'unsupported' | 'failed' | 'lost' | 'contrast';
/** A material sets up its programs and textures once, then draws frames. */
export type Material = (kit: Kit) => Drawer;
/** All that a theme has to say to be drawn. Keep it a module constant. */
export interface Look {
    /** What the page and its parts are made of. */
    draw: Material;
    /** Parts to draw besides the usual ones, for a material that has a look for them. */
    extraParts?: readonly Part[];
    /**
     * It is about light, so it has a look for the material `light`, and an app's
     * own part in a colour lights up while it is on. In any other, `light` may
     * be drawn as `accent` is, in the part's own colour.
     */
    givesLight?: boolean;
    /** CSS that belongs to the drawn look, such as fixes to parts beside it. */
    css?: string;
    /**
     * Draws the icons as well: GLSL that defines `vec4 icon(vec2 p)`, the colour
     * at a point measured from an icon's middle, with its alpha multiplied in.
     * The top of `icons.ts` lists what it has to work with.
     */
    icons?: string;
    /**
     * Draws charts and illustrations too: GLSL that defines `vec4 picture(vec2 p)`,
     * the colour of one of their shapes at a point measured from its middle, with
     * its alpha multiplied in. The end of `pictures.ts` lists what it has to work with.
     */
    pictures?: string;
    /**
     * Draws the words of a segmented control while its selection slides over them:
     * GLSL that defines `vec4 inscribed(vec2 p)`, the colour at a point in the
     * scene, with its alpha multiplied in. Where the selection comes to rest that
     * has to be `written(p)`, or the word would jump. The top of `letters.ts` lists
     * what it has to work with.
     */
    letters?: string;
    /** Markup the CSS points at, such as an SVG filter. */
    defs?: string;
    /** Its light keeps its place in the window, so a part changes as it scrolls by. */
    followsScroll?: boolean;
    /** It is changed by what is drawn over it, so the frame tells of `strokes`, and draws while a finger moves. */
    followsTouch?: boolean;
    /** It leaves the corners of what opens above the page clear. Any other look is made solid there. */
    hasLooseEdges?: boolean;
}

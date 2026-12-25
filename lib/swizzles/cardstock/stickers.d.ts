import type { Frame, Kit } from 'astryx-skeumorphic/scene';
export declare function createStickers({ gl, program, target, bindScreen }: Kit): {
    draw: (frame: Frame) => void;
    dispose: () => void;
};

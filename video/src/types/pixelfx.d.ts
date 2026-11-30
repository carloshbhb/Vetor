declare module 'pixelfx' {
  export interface PixelFxFrame {
    w: number;
    h: number;
    ox: number;
    oy: number;
    color: Uint32Array;
    light: Uint32Array;
  }

  export interface PixelFxInstance {
    update(deltaSeconds: number): void;
    draw(frame: PixelFxFrame, layer?: 'back' | 'front'): void;
  }

  export function createFrame(width: number, height: number, originX?: number, originY?: number): PixelFxFrame;
  export function clearFrame(frame: PixelFxFrame): PixelFxFrame;
  export function createFx(effect: { meta?: unknown }, options?: Record<string, unknown>): PixelFxInstance;
  export function composite(
    frame: PixelFxFrame,
    output: Uint8ClampedArray,
    background?: number | Uint32Array | null,
    lightK?: number
  ): Uint8ClampedArray;
}

declare module 'pixelfx/fx/weather/rain' {
  export const meta: {
    name: string;
    duration: number;
    loop: boolean;
    options: Record<string, unknown>;
  };
  export function draw(painter: unknown, timeSeconds: number, options: Record<string, unknown>): void;
  export function drawBack(painter: unknown, timeSeconds: number, options: Record<string, unknown>): void;
}

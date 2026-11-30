declare module 'p5.brush/standalone' {
  export const DEGREES: number;
  export const RADIANS: number;
  export function load(canvas: HTMLCanvasElement | OffscreenCanvas): void;
  export function clear(color?: string | number): void;
  export function render(): void;
  export function seed(value: number): void;
  export function noiseSeed(value: number): void;
  export function scaleBrushes(value: number): void;
  export function set(name: string, color?: string, weight?: number): void;
  export function noFill(): void;
  export function noStroke(): void;
  export function push(): void;
  export function pop(): void;
  export function translate(x: number, y: number): void;
  export function line(x1: number, y1: number, x2: number, y2: number): void;
  export function circle(x: number, y: number, diameter: number): void;
  export function rect(x: number, y: number, width: number, height: number, mode?: string): void;
  export function arc(x: number, y: number, width: number, height: number, start: number, stop: number): void;
  export function spline(points: Array<[number, number]>): void;
}

import React from "react";
import "./vendor/figures-engine.js";
import {useCurrentFrame, useVideoConfig} from "remotion";
import {FIGURE_SPEC} from "./timeline";

type FiguresApi = {
  svg: (spec: typeof FIGURE_SPEC, timeSeconds: number) => string;
};

declare global {
  // The upstream MIT engine exposes its pure SVG renderer on globalThis.
  var FIGURES: FiguresApi | undefined;
}

export const FiguresEngineSvg: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const api = globalThis.FIGURES;
  if (!api || typeof api.svg !== "function") {
    throw new Error("The vendored figures SVG engine did not initialize.");
  }
  const time = frame / fps;
  const svg = api.svg(FIGURE_SPEC, time);
  return (
    <div
      aria-hidden="true"
      style={{position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none"}}
      dangerouslySetInnerHTML={{__html: svg}}
    />
  );
};

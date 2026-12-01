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

type FiguresEngineSvgProps = {
  hasWorkClothes?: boolean;
};

export const FiguresEngineSvg: React.FC<FiguresEngineSvgProps> = ({hasWorkClothes = true}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const api = globalThis.FIGURES;
  if (!api || typeof api.svg !== "function") {
    throw new Error("The vendored figures SVG engine did not initialize.");
  }
  const time = frame / fps;
  const renderSpec = {
    ...FIGURE_SPEC,
    actors: FIGURE_SPEC.actors.map((actor) => ({
      ...actor,
      hasWorkClothes: hasWorkClothes && actor.hasWorkClothes !== false,
    })),
  };
  const svg = api.svg(renderSpec, time);
  return (
    <div
      aria-hidden="true"
      style={{position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none"}}
      dangerouslySetInnerHTML={{__html: svg}}
    />
  );
};

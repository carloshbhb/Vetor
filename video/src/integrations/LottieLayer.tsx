import React, { useEffect, useState } from "react";
import { Lottie, type LottieAnimationData } from "@remotion/lottie";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";

type LottieLayerProps = {
  /** Path relative to video/public/ (e.g. "lottie/dust-puff.json") or inline animation data. */
  src?: string;
  animationData?: LottieAnimationData;
  loop?: boolean;
  playbackRate?: number;
  style?: React.CSSProperties;
};

/**
 * Deterministic Lottie wrapper using @remotion/lottie + airbnb/lottie-web.
 * Waits for the JSON asset via delayRender() before Remotion captures frames.
 */
export const LottieLayer: React.FC<LottieLayerProps> = ({
  src,
  animationData: inlineData,
  loop = false,
  playbackRate = 1,
  style,
}) => {
  const [data, setData] = useState<LottieAnimationData | null>(inlineData ?? null);
  const [handle] = useState(() => (inlineData ? null : delayRender("Loading Lottie JSON")));

  useEffect(() => {
    if (inlineData || !src) return;
    let cancelled = false;
    fetch(staticFile(src))
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load Lottie asset: ${src} (${res.status})`);
        return res.json() as Promise<LottieAnimationData>;
      })
      .then((json) => {
        if (!cancelled) {
          setData(json);
          if (handle !== null) continueRender(handle);
        }
      })
      .catch((err) => {
        if (!cancelled) cancelRender(err);
      });
    return () => {
      cancelled = true;
    };
  }, [src, inlineData, handle]);

  if (!data) return null;

  return (
    <Lottie
      animationData={data}
      loop={loop}
      playbackRate={playbackRate}
      style={style}
    />
  );
};

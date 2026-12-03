import React, { useEffect } from "react";
import { useRive } from "@rive-app/react-canvas";
import { staticFile } from "remotion";

type RiveCharacterProps = {
  /** Path relative to video/public/ (e.g. "rive/stickman.riv"). */
  src: string;
  artboard?: string;
  stateMachines?: string | string[];
  /** Map of Rive State Machine boolean/number inputs driven by Remotion props. */
  inputs?: Record<string, number | boolean>;
  style?: React.CSSProperties;
};

/**
 * Rive (.riv) runtime wrapper (@rive-app/react-canvas) for 2D rigged characters and interactive motion.
 * Applies Rive inputs whenever props change and repaints the current runtime state.
 */
export const RiveCharacter: React.FC<RiveCharacterProps> = ({
  src,
  artboard,
  stateMachines = "State Machine 1",
  inputs,
  style,
}) => {
  const { rive, RiveComponent } = useRive({
    src: staticFile(src),
    artboard,
    stateMachines,
    autoplay: false,
  });

  useEffect(() => {
    if (!rive) return;
    const machineNames = Array.isArray(stateMachines) ? stateMachines : [stateMachines];
    if (inputs) {
      for (const machine of machineNames) {
        const smInputs = rive.stateMachineInputs(machine) || [];
        for (const input of smInputs) {
          if (Object.prototype.hasOwnProperty.call(inputs, input.name)) {
            input.value = inputs[input.name];
          }
        }
      }
    }
    // The installed @rive-app runtime does not expose a public per-frame
    // `advance()` on the high-level Rive instance, so repaint the current
    // state after applying inputs. Playback itself is driven by the runtime's
    // own render loop once the state machine is playing.
    rive.drawFrame();
  }, [rive, stateMachines, inputs]);

  return <RiveComponent style={{ width: "100%", height: "100%", ...style }} />;
};

import React, { useRef } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import LottieView from "lottie-react-native";
import { useDrawerAwareLottie } from "./useDrawerAwareLottie";

const LIGHTS = require("../../../assets/lottie/christmas-lights.json");

// christmas-lights.json is 461 × 143: the 461 × 71 strand plus 36 of empty
// space above and below, so the bulbs' glow isn't clipped by the view edges
// (a clipped glow shows as a faint horizontal line across the header).
const COMP_W = 461;
const COMP_H = 143;
const PAD_Y = 36;

/** Height of the strand itself at full screen width (use for layout). */
export const getLightsStrandHeight = (width: number) => (width * 71) / COMP_W;

type Props = {
  /** Y where the strand's top edge should sit (e.g. insets.top). */
  top: number;
  /** Strand width; defaults to the screen width. */
  width?: number;
};

/** Full-width hanging lights; never captures touches. */
const ChristmasLights: React.FC<Props> = ({ top, width: widthProp }) => {
  const { width: screenWidth } = useWindowDimensions();
  const width = widthProp ?? screenWidth;
  const scale = width / COMP_W;
  const height = COMP_H * scale;
  const lottieRef = useRef<LottieView>(null);
  // Pauses the lights while the side drawer slides (see hook).
  const { autoPlay } = useDrawerAwareLottie(lottieRef, true);

  return (
    <View
      pointerEvents="none"
      style={[styles.wrap, { top: top - PAD_Y * scale, height }]}
    >
      <LottieView
        ref={lottieRef}
        source={LIGHTS}
        autoPlay={autoPlay}
        loop
        resizeMode="contain"
        style={{ width, height }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 0, right: 0 },
});

export default React.memo(ChristmasLights);

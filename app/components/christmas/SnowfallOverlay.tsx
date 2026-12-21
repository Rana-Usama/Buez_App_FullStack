import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, StyleSheet, View } from "react-native";
import LottieView from "lottie-react-native";
import { useDrawerAwareLottie } from "./useDrawerAwareLottie";

const SNOW_ON_DARK = require("../../../assets/lottie/snow-falling.json");
// Same animation with flakes tinted #C8CFE6 (soft, light) so they read on light backgrounds.
const SNOW_ON_LIGHT = require("../../../assets/lottie/snow-falling-light.json");

type Props = {
  /** Playback speed. 1 = as authored. */
  speed?: number;
  /** "dark" = white flakes (night backgrounds), "light" = blue-grey flakes. */
  background?: "dark" | "light";
};

/**
 * Full-screen falling snow. Sits on top of the screen content and never
 * captures touches. With the system "Reduce Motion" setting on, it shows a
 * still frame of snow instead of animating.
 */
const SnowfallOverlay: React.FC<Props> = ({
  speed = 1,
  background = "dark",
}) => {
  const [reduceMotion, setReduceMotion] = useState(false);
  const lottieRef = useRef<LottieView>(null);
  // Pauses the snow while the side drawer slides (see hook).
  const { autoPlay } = useDrawerAwareLottie(lottieRef, !reduceMotion);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => mounted && setReduceMotion(enabled))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduceMotion,
    );
    return () => {
      mounted = false;
      sub?.remove();
    };
  }, []);

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <LottieView
        ref={lottieRef}
        source={background === "light" ? SNOW_ON_LIGHT : SNOW_ON_DARK}
        autoPlay={autoPlay}
        loop={!reduceMotion}
        progress={reduceMotion ? 0.3 : undefined}
        speed={speed}
        resizeMode="cover"
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
};

export default React.memo(SnowfallOverlay);

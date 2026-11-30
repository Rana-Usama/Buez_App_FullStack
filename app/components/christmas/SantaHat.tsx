import React from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { ChristmasColors } from "../../config/christmas";

type Props = {
  /** Outer size of the avatar the hat sits on (incl. ring/border). */
  avatarSize: number;
};

const RATIO = 96 / 120; // viewBox h / w

/**
 * Santa hat that sits tilted on top of a round avatar. Render it inside the
 * avatar's (position: relative) wrapper, after the image. It overhangs the
 * avatar's top by ~0.4 × avatarSize, so give the wrapper that much room.
 */
const SantaHat: React.FC<Props> = ({ avatarSize }) => {
  const width = avatarSize;
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.wrap,
        {
          width,
          height: width * RATIO,
          left: -avatarSize * 0.12,
          top: -avatarSize * 0.4,
        },
      ]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 120 96">
        {/* cap */}
        <Path
          d="M18 70 C20 40 40 14 70 10 C88 8 102 18 106 36 C100 30 92 28 86 32 C88 46 92 58 96 70 Z"
          fill={ChristmasColors.berry}
        />
        {/* shade */}
        <Path
          d="M70 10 C88 8 102 18 106 36 C100 30 92 28 86 32 C88 46 92 58 96 70 L80 70 C78 52 74 34 70 10 Z"
          fill="#9E2530"
        />
        {/* highlight */}
        <Path
          d="M30 62 C32 44 44 26 62 18 C50 30 42 46 40 62 Z"
          fill="#FFFFFF"
          opacity={0.18}
        />
        {/* fur brim */}
        <Rect
          x={10}
          y={62}
          width={94}
          height={22}
          rx={11}
          fill={ChristmasColors.snow}
        />
        <Rect x={10} y={74} width={94} height={10} rx={5} fill="#DDE3F0" />
        {/* pompom */}
        <Circle cx={106} cy={38} r={11} fill={ChristmasColors.snow} />
        <Circle cx={109} cy={41} r={6} fill="#DDE3F0" opacity={0.8} />
      </Svg>
    </View>
  );
};

/** Extra top space the hat needs above an avatar of this size. */
export const santaHatOverhang = (avatarSize: number) => avatarSize * 0.32;

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    transform: [{ rotate: "-18deg" }],
    zIndex: 5,
  },
});

export default React.memo(SantaHat);

import React from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, { Path, Polygon } from "react-native-svg";
import { ChristmasColors } from "../../config/christmas";

const VIEWBOX_W = 390;
const VIEWBOX_H = 120;

/** Navy hill, snow ground and two pine trees anchored to the screen bottom. */
const SnowyGround: React.FC = () => {
  const { width } = useWindowDimensions();
  const height = (width / VIEWBOX_W) * VIEWBOX_H;

  return (
    <View pointerEvents="none" style={[styles.wrap, { height }]}>
      <Svg
        width={width}
        height={height}
        viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
      >
        <Path d="M0 44 Q195 -6 390 44 V120 H0z" fill={ChristmasColors.navy} />
        <Path
          d="M0 74 Q195 34 390 74 V120 H0z"
          fill={ChristmasColors.snow}
          fillOpacity={0.95}
        />
        <Polygon
          points="44,14 58,38 52,38 64,60 24,60 36,38 30,38"
          fill={ChristmasColors.pine}
        />
        <Polygon
          points="346,24 358,44 353,44 364,64 328,64 339,44 334,44"
          fill={ChristmasColors.pine}
        />
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 0, right: 0, bottom: 0 },
});

export default React.memo(SnowyGround);

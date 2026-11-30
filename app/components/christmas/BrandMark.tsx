import React from "react";
import { Image, View } from "react-native";
import { Icons } from "../../config/theme";

// logo.png is 212 × 304: the tile spans x 15–198, y 7–193; the wordmark sits below.
const SRC_W = 212;
const SRC_H = 304;
const TILE_X = 15;
const TILE_Y = 7;
const TILE_SIZE = 184;

type Props = {
  size: number;
  /** Tint the whole mark, e.g. white = white tile with a see-through "b". */
  tintColor?: string;
};

/** Just the Buez "b" tile, cropped from the brand logo (no wordmark). */
const BrandMark: React.FC<Props> = ({ size, tintColor }) => {
  const k = size / TILE_SIZE;
  return (
    <View
      style={{ width: size, height: size, overflow: "hidden" }}
      accessible
      accessibilityLabel="Büez"
    >
      <Image
        source={Icons.logo}
        style={{
          position: "absolute",
          left: -TILE_X * k,
          top: -TILE_Y * k,
          width: SRC_W * k,
          height: SRC_H * k,
          tintColor,
        }}
        resizeMode="stretch"
      />
    </View>
  );
};

export default React.memo(BrandMark);

import React, { useMemo } from "react";
import { StyleSheet, View } from "react-native";

type Props = { color: string; opacity?: number; count?: number };

/** Static, deterministic snow dots for light backgrounds (no animation cost). */
const SnowDots: React.FC<Props> = ({ color, opacity = 0.6, count = 28 }) => {
  const dots = useMemo(() => {
    let seed = 7;
    const rnd = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    return Array.from({ length: count }, (_, i) => ({
      key: i,
      left: `${rnd() * 100}%` as `${number}%`,
      top: `${rnd() * 100}%` as `${number}%`,
      size: 3 + Math.round(rnd() * 3),
      opacity: opacity * (0.5 + rnd() * 0.5),
    }));
  }, [count, opacity]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {dots.map((d) => (
        <View
          key={d.key}
          style={{
            position: "absolute",
            left: d.left,
            top: d.top,
            width: d.size,
            height: d.size,
            borderRadius: d.size / 2,
            backgroundColor: color,
            opacity: d.opacity,
          }}
        />
      ))}
    </View>
  );
};

export default React.memo(SnowDots);

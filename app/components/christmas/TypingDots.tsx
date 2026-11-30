import React, { useEffect, useMemo, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { RFPercentage } from "react-native-responsive-fontsize";

type Props = { color: string };

/** Chat-style "typing…" indicator: three dots bouncing in turn. */
const TypingDots: React.FC<Props> = ({ color }) => {
  const dots = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;

  useEffect(() => {
    const loops = dots.map((value, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 150),
          Animated.timing(value, {
            toValue: 1,
            duration: 300,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration: 300,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.delay((2 - i) * 150),
        ]),
      ),
    );
    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [dots]);

  const dotStyles = useMemo(
    () =>
      dots.map((value) => ({
        opacity: value.interpolate({
          inputRange: [0, 1],
          outputRange: [0.35, 1],
        }),
        transform: [
          {
            translateY: value.interpolate({
              inputRange: [0, 1],
              outputRange: [0, -RFPercentage(0.7)],
            }),
          },
        ],
      })),
    [dots],
  );

  return (
    <View style={styles.row} accessibilityElementsHidden>
      {dotStyles.map((dotStyle, i) => (
        <Animated.View
          key={i}
          style={[styles.dot, { backgroundColor: color }, dotStyle]}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: RFPercentage(0.6),
    paddingVertical: RFPercentage(0.8),
  },
  dot: {
    width: RFPercentage(1),
    height: RFPercentage(1),
    borderRadius: RFPercentage(0.5),
  },
});

export default React.memo(TypingDots);

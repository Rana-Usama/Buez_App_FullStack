import React, { useEffect, useMemo, useRef } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  View,
} from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import { ChristmasColors } from "../../config/christmas";

type Props = { size: number };

const STAR = "M12 1l3.1 6.4 7 1-5.1 5 1.2 7L12 17.1 5.8 20.4l1.2-7-5.1-5 7-1z";

/**
 * Animated open gift for the Christmas purchase-success screen:
 * entrance — box pops in, lid springs open, star bursts out;
 * loop — lid bobs, star floats, small stars twinkle, confetti drifts.
 * Native driver only; all interpolations are built once (see the
 * native-driver notes in ChristmasOnboarding). Still pose with Reduce Motion.
 */
const AnimatedGift: React.FC<Props> = ({ size }) => {
  const enter = useRef(new Animated.Value(0)).current; // box + star pop
  const open = useRef(new Animated.Value(0)).current; // lid opening
  const loop = useRef(new Animated.Value(0)).current; // 0→1→0 forever
  const twinkle = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let cancelled = false;
    const running: Animated.CompositeAnimation[] = [];
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled) return;
        if (reduce) {
          enter.setValue(1);
          open.setValue(1);
          return;
        }
        const intro = Animated.sequence([
          Animated.spring(enter, {
            toValue: 1,
            friction: 6,
            tension: 70,
            useNativeDriver: true,
          }),
          Animated.spring(open, {
            toValue: 1,
            friction: 5,
            tension: 60,
            useNativeDriver: true,
          }),
        ]);
        const bob = Animated.loop(
          Animated.sequence([
            Animated.timing(loop, {
              toValue: 1,
              duration: 1400,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
            Animated.timing(loop, {
              toValue: 0,
              duration: 1400,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
          ]),
        );
        const sparkle = Animated.loop(
          Animated.timing(twinkle, {
            toValue: 1,
            duration: 1800,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
        );
        running.push(intro, bob, sparkle);
        intro.start(() => {
          if (cancelled) return;
          bob.start();
          sparkle.start();
        });
      });
    return () => {
      cancelled = true;
      running.forEach((a) => a.stop());
    };
  }, [enter, open, loop, twinkle]);

  const s = size;
  const styles: any = useMemo(() => {
    const boxW = s * 0.42;
    const boxH = s * 0.3;
    const lidW = s * 0.48;
    const lidH = s * 0.11;
    return {
      boxW,
      boxH,
      lidW,
      lidH,
      box: {
        transform: [
          {
            scale: enter.interpolate({
              inputRange: [0, 1],
              outputRange: [0.4, 1],
            }),
          },
        ],
        opacity: enter.interpolate({
          inputRange: [0, 0.3, 1],
          outputRange: [0, 1, 1],
        }),
      },
      lid: {
        opacity: enter,
        transform: [
          {
            translateY: Animated.add(
              open.interpolate({
                inputRange: [0, 1],
                outputRange: [0, -s * 0.09],
              }),
              loop.interpolate({
                inputRange: [0, 1],
                outputRange: [0, -s * 0.015],
              }),
            ),
          },
          {
            translateX: open.interpolate({
              inputRange: [0, 1],
              outputRange: [0, -s * 0.03],
            }),
          },
          {
            rotate: Animated.add(
              open.interpolate({ inputRange: [0, 1], outputRange: [0, -14] }),
              loop.interpolate({ inputRange: [0, 1], outputRange: [0, -3] }),
            ).interpolate({
              inputRange: [-17, 0],
              outputRange: ["-17deg", "0deg"],
            }),
          },
        ],
      },
      star: {
        opacity: open,
        transform: [
          {
            translateY: Animated.add(
              open.interpolate({
                inputRange: [0, 1],
                outputRange: [s * 0.18, 0],
              }),
              loop.interpolate({
                inputRange: [0, 1],
                outputRange: [0, -s * 0.025],
              }),
            ),
          },
          {
            scale: open.interpolate({
              inputRange: [0, 1],
              outputRange: [0.2, 1],
            }),
          },
          {
            rotate: loop.interpolate({
              inputRange: [0, 1],
              outputRange: ["-6deg", "6deg"],
            }),
          },
        ],
      },
      twinkleA: {
        opacity: twinkle.interpolate({
          inputRange: [0, 0.5, 1],
          outputRange: [1, 0.3, 1],
        }),
        transform: [
          {
            scale: twinkle.interpolate({
              inputRange: [0, 0.5, 1],
              outputRange: [1, 0.7, 1],
            }),
          },
        ],
      },
      twinkleB: {
        opacity: twinkle.interpolate({
          inputRange: [0, 0.5, 1],
          outputRange: [0.3, 1, 0.3],
        }),
        transform: [
          {
            scale: twinkle.interpolate({
              inputRange: [0, 0.5, 1],
              outputRange: [0.7, 1, 0.7],
            }),
          },
        ],
      },
      confetti: {
        opacity: open,
        transform: [
          {
            translateY: loop.interpolate({
              inputRange: [0, 1],
              outputRange: [0, -s * 0.03],
            }),
          },
        ],
      },
    };
  }, [s, enter, open, loop, twinkle]);

  const inner = s * 0.74;
  const boxLeft = (s - styles.boxW) / 2;
  const boxTop = s * 0.52;
  const lidLeft = (s - styles.lidW) / 2;
  const lidTop = boxTop - styles.lidH + 2;

  return (
    <View
      style={{ width: s, height: s }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {/* Rings */}
      <View
        style={[
          local.circle,
          {
            width: s,
            height: s,
            borderRadius: s / 2,
            backgroundColor: "rgba(255,255,255,0.08)",
          },
        ]}
      />
      <View
        style={[
          local.circle,
          {
            width: inner,
            height: inner,
            borderRadius: inner / 2,
            left: (s - inner) / 2,
            top: (s - inner) / 2,
            backgroundColor: ChristmasColors.night,
          },
        ]}
      />

      {/* Confetti */}
      <Animated.View
        style={[local.abs, { left: s * 0.33, top: s * 0.34 }, styles.confetti]}
      >
        <View
          style={[
            local.dot,
            { width: s * 0.035, height: s * 0.035, backgroundColor: "#E06BB0" },
          ]}
        />
      </Animated.View>
      <Animated.View
        style={[local.abs, { left: s * 0.42, top: s * 0.26 }, styles.confetti]}
      >
        <View
          style={[
            local.dot,
            {
              width: s * 0.028,
              height: s * 0.028,
              backgroundColor: ChristmasColors.white,
            },
          ]}
        />
      </Animated.View>
      <Animated.View
        style={[local.abs, { left: s * 0.6, top: s * 0.27 }, styles.confetti]}
      >
        <View
          style={[
            local.dot,
            {
              width: s * 0.025,
              height: s * 0.025,
              backgroundColor: ChristmasColors.berry,
            },
          ]}
        />
      </Animated.View>

      {/* Small twinkling stars */}
      <Animated.View
        style={[local.abs, { left: s * 0.24, top: s * 0.24 }, styles.twinkleA]}
      >
        <Svg width={s * 0.07} height={s * 0.07} viewBox="0 0 24 24">
          <Path d={STAR} fill={ChristmasColors.gold} />
        </Svg>
      </Animated.View>
      <Animated.View
        style={[local.abs, { left: s * 0.7, top: s * 0.3 }, styles.twinkleB]}
      >
        <Svg width={s * 0.065} height={s * 0.065} viewBox="0 0 24 24">
          <Path d={STAR} fill={ChristmasColors.gold} />
        </Svg>
      </Animated.View>

      {/* Big star bursting out of the box */}
      <Animated.View
        style={[local.abs, { left: s * 0.43, top: s * 0.12 }, styles.star]}
      >
        <Svg width={s * 0.15} height={s * 0.15} viewBox="0 0 24 24">
          <Path d={STAR} fill={ChristmasColors.gold} />
        </Svg>
      </Animated.View>

      {/* Box */}
      <Animated.View
        style={[local.abs, { left: boxLeft, top: boxTop }, styles.box]}
      >
        <Svg width={styles.boxW} height={styles.boxH} viewBox="0 0 100 72">
          <Rect
            x={0}
            y={0}
            width={100}
            height={72}
            rx={6}
            fill={ChristmasColors.berry}
          />
          <Rect
            x={0}
            y={0}
            width={100}
            height={8}
            fill="#9E2530"
            opacity={0.55}
          />
          <Rect
            x={42}
            y={0}
            width={16}
            height={72}
            fill={ChristmasColors.gold}
          />
        </Svg>
      </Animated.View>

      {/* Lid (opens up and to the left, then bobs) */}
      <Animated.View
        style={[local.abs, { left: lidLeft, top: lidTop }, styles.lid]}
      >
        <Svg width={styles.lidW} height={styles.lidH} viewBox="0 0 100 24">
          <Rect x={0} y={0} width={100} height={24} rx={5} fill="#D04A51" />
          <Rect
            x={43}
            y={0}
            width={14}
            height={24}
            fill={ChristmasColors.gold}
          />
        </Svg>
      </Animated.View>
    </View>
  );
};

const local = StyleSheet.create({
  circle: { position: "absolute" },
  abs: { position: "absolute" },
  dot: { borderRadius: 999 },
});

export default React.memo(AnimatedGift);

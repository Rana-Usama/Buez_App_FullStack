import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
  ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RFPercentage } from "react-native-responsive-fontsize";
import LottieView from "lottie-react-native";
import { ChristmasColors } from "../../config/christmas";
import BrandMark from "./BrandMark";
import SnowfallOverlay from "./SnowfallOverlay";
import TypewriterText from "./TypewriterText";
import TypingDots from "./TypingDots";

export type ChristmasSlide = {
  title: string;
  description: string;
  lottie: any;
  /** Small pill above the title, e.g. "Help is the best gift". */
  tag?: string;
  /** Pill colour: pine (default) or gold, e.g. the Founder badge. */
  tagTone?: "pine" | "gold";
  /**
   * Play the intro once, then loop only [loopFrom, loopTo]. Used when frame 0
   * is empty (build-in intro) so the loop doesn't blink every cycle.
   */
  loopFrom?: number;
  loopTo?: number;
  /** width / height of the Lottie composition. Defaults to 1 (square). */
  aspectRatio?: number;
  /** Span the full screen width (ignores the side padding), e.g. wide scenes. */
  fullBleed?: boolean;
};

type Props = {
  slides: ChristmasSlide[];
  activeIndex: number;
  fadeAnim: Animated.Value;
  isDark: boolean;
  skipLabel: string;
  nextLabel: string;
  onNext: () => void;
  onSkip: () => void;
  onDotPress: (index: number) => void;
};

const SLIDE_DURATION = 480;
// Copy timing: fade out → swap → title types → typing dots → description types.
const COPY_OUT_DURATION = 220;
const COPY_IN_DURATION = 320;
const TITLE_CHAR_MS = 45;
const DESC_CHAR_MS = 20;
const TYPING_DOTS_MS = 800;

type CopyPhase = "title" | "dots" | "desc" | "done";

const SlideLottie: React.FC<{
  slide: ChristmasSlide;
  active: boolean;
  width: number;
  height: number;
  horizontalBleed: number;
}> = ({ slide, active, width, height, horizontalBleed }) => {
  const ref = useRef<LottieView>(null);
  const activeRef = useRef(active);
  const isFirstRun = useRef(true);
  const segmented = slide.loopFrom != null && slide.loopTo != null;

  // Every slide stays mounted (parsed once, images decoded once), so switching
  // slides never waits on a fresh Lottie load. Only the visible one plays.
  useEffect(() => {
    activeRef.current = active;
    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }
    if (active) {
      ref.current?.reset();
      ref.current?.play();
      return;
    }
    // Keep the outgoing animation moving while it fades out, then pause it.
    const timer = setTimeout(() => ref.current?.pause(), SLIDE_DURATION);
    return () => clearTimeout(timer);
  }, [active]);

  return (
    <LottieView
      ref={ref}
      source={slide.lottie}
      autoPlay={active}
      loop={!segmented}
      onAnimationFinish={(isCancelled) => {
        if (!isCancelled && segmented && activeRef.current) {
          ref.current?.play(slide.loopFrom as number, slide.loopTo as number);
        }
      }}
      style={{ width, height, marginHorizontal: -horizontalBleed }}
    />
  );
};

/**
 * Christmas layout for the onboarding carousel. Purely presentational: slide
 * data, navigation and the "onboard" flag stay in screens/Onboarding.tsx.
 */
const ChristmasOnboarding: React.FC<Props> = ({
  slides,
  activeIndex,
  fadeAnim,
  isDark,
  skipLabel,
  nextLabel,
  onNext,
  onSkip,
  onDotPress,
}) => {
  const { width } = useWindowDimensions();

  // ── Illustration: crossfade + slide, driven by one native value ──
  const position = useRef(new Animated.Value(activeIndex)).current;
  useEffect(() => {
    Animated.timing(position, {
      toValue: activeIndex,
      duration: SLIDE_DURATION,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [activeIndex, position]);

  const bodyStyle = useMemo(
    () => ({
      opacity: fadeAnim,
      transform: [
        {
          scale: fadeAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [0.95, 1],
          }),
        },
      ],
    }),
    [fadeAnim],
  );

  // Built once per layout (see the native-driver notes below).
  const stageStyles = useMemo(
    () =>
      slides.map((_, index) => {
        const inputRange = [index - 1, index, index + 1];
        const style: Animated.WithAnimatedObject<ViewStyle> = {
          opacity: position.interpolate({
            inputRange,
            outputRange: [0, 1, 0],
            extrapolate: "clamp",
          }),
          transform: [
            {
              translateX: position.interpolate({
                inputRange,
                outputRange: [width * 0.3, 0, -width * 0.3],
                extrapolate: "clamp",
              }),
            },
            {
              scale: position.interpolate({
                inputRange,
                outputRange: [0.92, 1, 0.92],
                extrapolate: "clamp",
              }),
            },
          ],
        };
        return style;
      }),
    // Only the slide COUNT matters; the parent rebuilds `slides` every render
    // and fresh interpolations mid-animation would stop it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slides.length, position, width],
  );

  // ── Copy: fade out → swap → title types letter by letter → typing dots →
  //    description types letter by letter ──
  // Native-driver notes: the copy style is built once (fresh interpolations
  // mid-animation stop it) and the animated wrapper is never unmounted.
  const [copy, setCopy] = useState<{ index: number; phase: CopyPhase }>({
    index: activeIndex,
    phase: "title",
  });
  const textIndex = copy.index;
  const copyAnim = useRef(new Animated.Value(1)).current;
  const copyStyle = useMemo(
    () => ({
      opacity: copyAnim,
      transform: [
        {
          translateY: copyAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [RFPercentage(1), 0],
          }),
        },
      ],
    }),
    [copyAnim],
  );
  const transitionId = useRef(0);

  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduceMotion)
      .catch(() => {});
  }, []);

  const fadeCopyIn = () => {
    copyAnim.stopAnimation();
    Animated.timing(copyAnim, {
      toValue: 1,
      duration: COPY_IN_DURATION,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  // Step changed → fade the current copy out, then swap and restart typing.
  useEffect(() => {
    const id = ++transitionId.current; // cancels any pending swap
    if (activeIndex === copy.index) {
      fadeCopyIn(); // quick back-and-forth landed on the copy already shown
      return;
    }
    copyAnim.stopAnimation();
    Animated.timing(copyAnim, {
      toValue: 0,
      duration: COPY_OUT_DURATION,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: true,
    }).start(() => {
      if (id === transitionId.current) {
        setCopy({ index: activeIndex, phase: "title" });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex]);

  // New copy rendered → fade its block (tag pill) in while the title types.
  useEffect(() => {
    fadeCopyIn();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textIndex]);

  // Typing dots between title and description.
  useEffect(() => {
    if (copy.phase !== "dots") return;
    const timer = setTimeout(() => advance(copy.index, "desc"), TYPING_DOTS_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [copy]);

  const advance = (index: number, phase: CopyPhase) =>
    setCopy((prev) => (prev.index === index ? { index, phase } : prev));

  const phase = copy.phase;
  const slide = slides[textIndex];
  const sidePadding = RFPercentage(3);
  const sizeFor = (item: ChristmasSlide) => {
    const ratio = item.aspectRatio ?? 1;
    const w = item.fullBleed
      ? width
      : Math.min(width - sidePadding * 2, RFPercentage(44) * ratio);
    return { width: w, height: w / ratio };
  };
  const sizes = slides.map(sizeFor);
  // Fixed stage = tallest illustration, so the copy below never jumps.
  const stageHeight = Math.max(...sizes.map((size) => size.height));

  const c = isDark
    ? {
        bg: ChristmasColors.night,
        brand: ChristmasColors.white,
        title: ChristmasColors.white,
        body: ChristmasColors.onNavy,
        skip: ChristmasColors.onNavy,
        dotActive: ChristmasColors.gold,
        dotInactive: ChristmasColors.dotInactiveDark,
        tagBg: ChristmasColors.pineTintDark,
        tagText: ChristmasColors.pineOnDark,
        goldTagBg: ChristmasColors.goldTintDark,
        goldTagText: ChristmasColors.gold,
      }
    : {
        bg: ChristmasColors.snow,
        brand: ChristmasColors.navy,
        title: ChristmasColors.navy,
        body: ChristmasColors.onSnow,
        skip: ChristmasColors.onSnow,
        dotActive: ChristmasColors.navy,
        dotInactive: ChristmasColors.dotInactive,
        tagBg: ChristmasColors.pineTint,
        tagText: ChristmasColors.pine,
        goldTagBg: ChristmasColors.goldTint,
        goldTagText: ChristmasColors.goldOnSnow,
      };
  const isGoldTag = slide.tagTone === "gold";

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: c.bg }]}>
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        backgroundColor="transparent"
        translucent
      />
      {/* Top bar */}
      <View style={styles.topBar}>
        <View style={styles.brand}>
          <BrandMark size={RFPercentage(4.6)} />
          <Text style={[styles.brandText, { color: c.brand }]}>Büez</Text>
        </View>
        <TouchableOpacity
          onPress={onSkip}
          activeOpacity={0.7}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          accessibilityRole="button"
        >
          <Text style={[styles.skip, { color: c.skip }]}>{skipLabel}</Text>
        </TouchableOpacity>
      </View>

      {/* Slide */}
      <Animated.View style={[styles.body, bodyStyle]}>
        <View style={[styles.stage, { height: stageHeight }]}>
          {slides.map((item, index) => {
            const active = index === activeIndex;
            return (
              <Animated.View
                key={index}
                pointerEvents="none"
                style={[styles.stageItem, stageStyles[index]]}
              >
                <SlideLottie
                  slide={item}
                  active={active}
                  width={sizes[index].width}
                  height={sizes[index].height}
                  horizontalBleed={item.fullBleed ? sidePadding : 0}
                />
              </Animated.View>
            );
          })}
        </View>

        <Animated.View style={[styles.copy, copyStyle]}>
          {/* Always mounted (display:none when a step has no tag). */}
          <View
            style={[
              styles.tag,
              { backgroundColor: isGoldTag ? c.goldTagBg : c.tagBg },
              !slide.tag && styles.hidden,
            ]}
          >
            <Text
              style={[
                styles.tagText,
                { color: isGoldTag ? c.goldTagText : c.tagText },
              ]}
            >
              {slide.tag}
            </Text>
          </View>

          <TypewriterText
            text={slide.title}
            play
            instant={reduceMotion}
            charDelay={TITLE_CHAR_MS}
            onDone={() => advance(textIndex, reduceMotion ? "desc" : "dots")}
            style={[styles.title, { color: c.title }]}
          />

          <View>
            <TypewriterText
              text={slide.description}
              play={phase === "desc" || phase === "done"}
              instant={reduceMotion}
              charDelay={DESC_CHAR_MS}
              onDone={() => advance(textIndex, "done")}
              style={[styles.desc, { color: c.body }]}
            />
            {phase === "dots" && (
              <View style={styles.dotsOverlay} pointerEvents="none">
                <TypingDots color={c.body} />
              </View>
            )}
          </View>
        </Animated.View>
      </Animated.View>

      {/* Footer */}
      <View style={styles.footer}>
        <View style={styles.dots}>
          {slides.map((_, index) => {
            const active = index === activeIndex;
            return (
              <TouchableOpacity
                key={index}
                onPress={() => onDotPress(index)}
                activeOpacity={0.8}
                hitSlop={{ top: 10, bottom: 10, left: 4, right: 4 }}
                accessibilityRole="button"
                accessibilityLabel={`${index + 1} / ${slides.length}`}
                accessibilityState={{ selected: active }}
                style={[
                  styles.dot,
                  {
                    width: active ? RFPercentage(3) : RFPercentage(1),
                    backgroundColor: active ? c.dotActive : c.dotInactive,
                  },
                ]}
              />
            );
          })}
        </View>
        <TouchableOpacity
          onPress={onNext}
          activeOpacity={0.85}
          style={styles.nextButton}
          accessibilityRole="button"
        >
          <Text style={styles.nextText}>{nextLabel}</Text>
        </TouchableOpacity>
      </View>

      {/* Falling snow over the whole screen (same as the splash); never captures touches */}
      <SnowfallOverlay background={isDark ? "dark" : "light"} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: RFPercentage(3), // keep in sync with sidePadding
    overflow: "hidden",
  },
  topBar: {
    marginTop: RFPercentage(1.5),
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: RFPercentage(1.2),
  },
  brandText: {
    fontSize: RFPercentage(2.2),
    fontFamily: "Poppins_600SemiBold",
  },
  skip: {
    fontSize: RFPercentage(1.9),
    fontFamily: "Poppins_400Regular",
  },
  body: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  hidden: { display: "none" },
  // Typing dots sit where the description's first line will appear.
  dotsOverlay: {
    position: "absolute",
    top: RFPercentage(1.5),
    left: 0,
    right: 0,
    alignItems: "center",
  },
  stage: {
    alignSelf: "stretch",
  },
  stageItem: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  copy: {
    alignItems: "center",
    marginTop: RFPercentage(3),
    paddingHorizontal: RFPercentage(1),
  },
  tag: {
    paddingHorizontal: RFPercentage(1.8),
    paddingVertical: RFPercentage(0.6),
    borderRadius: 999,
    marginBottom: RFPercentage(1.8),
  },
  tagText: {
    fontSize: RFPercentage(1.4),
    fontFamily: "Poppins_600SemiBold",
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  title: {
    fontSize: RFPercentage(2.7),
    fontFamily: "Poppins_700Bold",
    textAlign: "center",
  },
  desc: {
    marginTop: RFPercentage(1.5),
    fontSize: RFPercentage(1.8),
    lineHeight: RFPercentage(2.8),
    fontFamily: "Poppins_400Regular",
    textAlign: "center",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: RFPercentage(3),
    paddingTop: RFPercentage(2),
  },
  dots: {
    flexDirection: "row",
    alignItems: "center",
    gap: RFPercentage(0.8),
  },
  dot: {
    height: RFPercentage(1),
    borderRadius: RFPercentage(1),
  },
  nextButton: {
    backgroundColor: ChristmasColors.navy,
    borderRadius: RFPercentage(2),
    paddingHorizontal: RFPercentage(3.5),
    height: RFPercentage(6.6),
    minWidth: RFPercentage(13),
    alignItems: "center",
    justifyContent: "center",
  },
  nextText: {
    color: ChristmasColors.white,
    fontSize: RFPercentage(2),
    fontFamily: "Poppins_600SemiBold",
  },
});

export default ChristmasOnboarding;

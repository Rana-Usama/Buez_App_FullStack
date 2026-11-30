import React from "react";
import {
  Animated,
  Image,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { RFPercentage } from "react-native-responsive-fontsize";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { Icons } from "../../config/theme";
import { ChristmasColors } from "../../config/christmas";
import SnowfallOverlay from "./SnowfallOverlay";
import SnowyGround from "./SnowyGround";

type Props = {
  logoOpacity: Animated.Value;
  logoScale: Animated.Value;
  taglineOpacity: Animated.Value;
  messageOpacity: Animated.Value;
  progressWidth: Animated.AnimatedInterpolation<string | number>;
  tagline: string;
  message: string;
  footer: string;
};

// Source logo is 212 × 304 (tile + "Büez" wordmark).
const LOGO_W = RFPercentage(17);
const LOGO_H = (LOGO_W * 304) / 212;
const STAR_SIZE = RFPercentage(4.2);

/**
 * Christmas variant of the splash / Decider screen. Purely presentational:
 * all animation values and routing stay in DeciderScreen.
 */
const ChristmasSplash: React.FC<Props> = ({
  logoOpacity,
  logoScale,
  taglineOpacity,
  messageOpacity,
  progressWidth,
  tagline,
  message,
  footer,
}) => {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        backgroundColor="transparent"
        translucent
      />

      <SnowyGround />

      <View style={styles.center}>
        <Animated.View
          style={{ opacity: logoOpacity, transform: [{ scale: logoScale }] }}
        >
          {/* Brand logo tinted white: white tile, night-sky "b" cut-out, white wordmark */}
          <Image
            source={Icons.logo}
            style={styles.logo}
            resizeMode="contain"
            accessibilityLabel="Büez"
          />
          <Svg
            width={STAR_SIZE}
            height={STAR_SIZE}
            viewBox="0 0 24 24"
            style={styles.star}
          >
            <Path
              d="M12 1l3.1 6.4 7 1-5.1 5 1.2 7L12 17.1 5.8 20.4l1.2-7-5.1-5 7-1z"
              fill={ChristmasColors.gold}
            />
          </Svg>
        </Animated.View>

        <Animated.Text style={[styles.tagline, { opacity: taglineOpacity }]}>
          {tagline}
        </Animated.Text>

        <View style={styles.progressBlock}>
          <View style={styles.progressTrack}>
            <Animated.View
              style={[styles.progressFill, { width: progressWidth }]}
            />
          </View>
          <Animated.Text style={[styles.message, { opacity: messageOpacity }]}>
            {message}
          </Animated.Text>
        </View>
      </View>

      <Text
        style={[
          styles.footer,
          { bottom: Math.max(insets.bottom, RFPercentage(1.5)) },
        ]}
      >
        {footer}
      </Text>

      {/* Falling snow over everything; never captures touches */}
      <SnowfallOverlay />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ChristmasColors.night,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: RFPercentage(5),
    paddingBottom: RFPercentage(6),
  },
  logo: {
    width: LOGO_W,
    height: LOGO_H,
    tintColor: ChristmasColors.white,
  },
  star: {
    position: "absolute",
    top: -STAR_SIZE * 0.35,
    right: -STAR_SIZE * 0.35,
  },
  tagline: {
    marginTop: RFPercentage(1.5),
    fontSize: RFPercentage(1.9),
    fontFamily: "Poppins_500Medium",
    color: ChristmasColors.onNavy,
    textAlign: "center",
    letterSpacing: 0.3,
  },
  progressBlock: {
    width: "62%",
    alignItems: "center",
    gap: RFPercentage(1.5),
    marginTop: RFPercentage(8),
  },
  progressTrack: {
    width: "100%",
    height: RFPercentage(0.7),
    borderRadius: RFPercentage(1),
    overflow: "hidden",
    backgroundColor: ChristmasColors.progressTrack,
  },
  progressFill: {
    height: "100%",
    borderRadius: RFPercentage(1),
    backgroundColor: ChristmasColors.gold,
  },
  message: {
    fontSize: RFPercentage(1.7),
    fontFamily: "Poppins_400Regular",
    color: ChristmasColors.white,
    textAlign: "center",
  },
  footer: {
    position: "absolute",
    alignSelf: "center",
    fontSize: RFPercentage(1.4),
    fontFamily: "Poppins_400Regular",
    color: ChristmasColors.onSnow,
  },
});

export default ChristmasSplash;

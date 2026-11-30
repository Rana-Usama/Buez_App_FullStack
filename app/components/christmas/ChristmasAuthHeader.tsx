import React from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RFPercentage } from "react-native-responsive-fontsize";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Path } from "react-native-svg";
import { ChristmasColors } from "../../config/christmas";
import BrandMark from "./BrandMark";
import SnowfallOverlay from "./SnowfallOverlay";
import ChristmasLights, { getLightsStrandHeight } from "./ChristmasLights";

type Props = {
  /** Show the white Büez tile in the band (Login / Signup). */
  showLogo?: boolean;
  /** Small centred title in the band (replaces CustomNav on ForgotPassword). */
  navTitle?: string;
  /** Renders a back button in the band when set. */
  onBack?: () => void;
};

/**
 * Christmas header band for the auth screens: navy band under the status bar,
 * hanging lights (Lottie), falling snow (Lottie), optional logo tile / back button,
 * and a curved bottom edge. Presentational only — the form stays in the screen.
 */
const ChristmasAuthHeader: React.FC<Props> = ({
  showLogo = true,
  navTitle,
  onBack,
}) => {
  const insets = useSafeAreaInsets();
  const { width, height: screenHeight } = useWindowDimensions();
  const lightsHeight = getLightsStrandHeight(width);
  const curveHeight = RFPercentage(3);
  const logoSize = RFPercentage(7);

  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.band,
          {
            paddingTop: insets.top + lightsHeight * (showLogo ? 0.95 : 1),
            paddingBottom: showLogo ? RFPercentage(2.5) : RFPercentage(1),
          },
        ]}
      >
        <View
          pointerEvents="none"
          style={[styles.snow, { width, height: screenHeight }]}
        >
          <SnowfallOverlay background="dark" />
        </View>

        <ChristmasLights top={insets.top} />

        {(!!onBack || !!navTitle) && (
          <View style={styles.navRow}>
            <View style={styles.navSide}>
              {!!onBack && (
                <TouchableOpacity
                  onPress={onBack}
                  activeOpacity={0.7}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  accessibilityRole="button"
                  style={styles.backButton}
                >
                  <Ionicons
                    name="chevron-back"
                    size={20}
                    color={ChristmasColors.white}
                  />
                </TouchableOpacity>
              )}
            </View>
            {!!navTitle && (
              <Text style={styles.navTitle} numberOfLines={1}>
                {navTitle}
              </Text>
            )}
            <View style={styles.navSide} />
          </View>
        )}

        {showLogo && (
          <View style={styles.logoWrap}>
            <BrandMark size={logoSize} tintColor={ChristmasColors.white} />
          </View>
        )}
      </View>

      {/* Curved bottom edge: low at the sides, rising in the middle. */}
      <Svg
        width={width}
        height={curveHeight}
        viewBox={`0 0 ${width} ${curveHeight}`}
      >
        <Path
          d={`M0 0 H${width} V${curveHeight} Q${width / 2} ${-curveHeight} 0 ${curveHeight} Z`}
          fill={ChristmasColors.navy}
        />
      </Svg>
    </View>
  );
};

type GreetingProps = { title: string; greeting: string; isDark: boolean };

/** Left-aligned "Welcome Back / Merry Christmas!" block under the band. */
export const ChristmasAuthGreeting: React.FC<GreetingProps> = ({
  title,
  greeting,
  isDark,
}) => (
  <View style={styles.greetingBlock}>
    <Text
      style={[
        styles.greetingTitle,
        { color: isDark ? ChristmasColors.white : ChristmasColors.navy },
      ]}
    >
      {title}
    </Text>
    <Text
      style={[
        styles.greetingText,
        { color: isDark ? ChristmasColors.berryOnDark : ChristmasColors.berry },
      ]}
    >
      {greeting}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  wrapper: {
    alignSelf: "stretch",
  },
  band: {
    backgroundColor: ChristmasColors.navy,
    alignItems: "center",
    overflow: "hidden",
  },
  snow: {
    position: "absolute",
    top: 0,
    left: 0,
  },
  logoWrap: {
    marginTop: RFPercentage(1),
  },
  navRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: RFPercentage(2.5),
    marginTop: RFPercentage(0.5),
  },
  navSide: {
    width: RFPercentage(4.5),
  },
  backButton: {
    width: RFPercentage(4.5),
    height: RFPercentage(4.5),
    borderRadius: RFPercentage(1.4),
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  navTitle: {
    flex: 1,
    textAlign: "center",
    color: ChristmasColors.white,
    fontSize: RFPercentage(2.1),
    fontFamily: "Poppins_600SemiBold",
  },
  greetingBlock: {
    width: "88%",
    alignSelf: "center",
    marginTop: RFPercentage(3),
    marginBottom: RFPercentage(1),
  },
  greetingTitle: {
    fontSize: RFPercentage(3.3),
    fontFamily: "Poppins_700Bold",
  },
  greetingText: {
    marginTop: RFPercentage(0.3),
    fontSize: RFPercentage(1.9),
    fontFamily: "Poppins_500Medium",
  },
});

export default React.memo(ChristmasAuthHeader);

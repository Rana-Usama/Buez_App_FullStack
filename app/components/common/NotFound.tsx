import { StyleSheet, Text, View, Image } from "react-native";
import React from "react";
import Colors from "../../config/Colors";
import { RFPercentage } from "react-native-responsive-fontsize";
import { Icons } from "../../config/theme";
import { useAppTheme } from "../../contexts/themeContext";
import LottieView from "lottie-react-native";

// Christmas empty state: snowman in a Santa hat (840×840 comp, cropped tight).
const SANTA_ANIMATION = require("../../../assets/lottie/santa-animation.json");

interface NotFoundProps {
  title: string;
  /** Optional second line under the title (used by the Christmas empty states). */
  subtitle?: string;
  /** Christmas campaign: animated snowman instead of the static illustration. */
  christmas?: boolean;
}

const NotFound: React.FC<NotFoundProps> = ({ title, subtitle, christmas = false }) => {
  const {theme} = useAppTheme()
  const isDark = theme.mode === "dark";
  return (
    <View style={styles.notFoundWrapper}>
      {christmas ? (
        <LottieView
          source={SANTA_ANIMATION}
          autoPlay
          loop
          resizeMode="contain"
          style={styles.christmasAnimation}
        />
      ) : (
        <View
          style={[
            styles.emptyIllustrationWrap,
            { backgroundColor: isDark ? theme.lightWhite : Colors.white12 },
          ]}
        >
          <Image
            source={Icons.empty}
            style={styles.emptyIllustration}
            resizeMode="contain"
          />
        </View>
      )}
      <Text
        style={[
          styles.notFoundText,
          { color: theme.darkGrey },
          christmas && styles.christmasTitle,
        ]}
      >
        {title}
      </Text>
      {subtitle ? (
        <Text style={[styles.subtitle, { color: theme.heading }]}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
};

export default NotFound;

const styles = StyleSheet.create({
  notFoundWrapper: {
    marginTop: RFPercentage(20),
    justifyContent: "center",
    alignItems: "center",
    // Stretch to the parent and pad the sides with fixed values: a % width on
    // the text could not resolve inside the lists, so the line ran past the screen.
    alignSelf: "stretch",
    paddingHorizontal: RFPercentage(4),
  },
  emptyIllustrationWrap: {
    width: RFPercentage(24),
    height: RFPercentage(24),
    borderRadius: RFPercentage(100),
    alignItems: "center",
    justifyContent: "center",
    marginBottom: RFPercentage(3),
  },
  christmasAnimation: {
    width: RFPercentage(24),
    height: RFPercentage(24),
    marginBottom: RFPercentage(2),
  },
  emptyIllustration: {
    width: RFPercentage(15),
    height: RFPercentage(15),
  },
  christmasTitle: {
    fontSize: RFPercentage(2.2),
    fontFamily: "Poppins_600SemiBold",
    textAlign: "center",
    alignSelf: "stretch",
  },
  subtitle: {
    fontSize: RFPercentage(1.65),
    fontFamily: "Poppins_400Regular",
    textAlign: "center",
    lineHeight: RFPercentage(2.4),
    marginTop: RFPercentage(0.8),
    alignSelf: "stretch",
  },
  notFoundText: { color: Colors.darkGrey, fontSize: RFPercentage(1.8), fontFamily: "Poppins_400Regular" },
});

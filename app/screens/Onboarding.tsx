import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Animated,
  Platform,
  StatusBar,
} from "react-native";
import { RFPercentage } from "react-native-responsive-fontsize";
import { LinearGradient } from "expo-linear-gradient";
import * as SecureStore from "expo-secure-store";
import LottieView from "lottie-react-native";
import i18n from "../translation/i18n";
// components
import Screen from "../components/Screen";
import Feather from "@expo/vector-icons/Feather";
// config
import Colors from "../config/Colors";
import { Icons } from "../config/theme";
import { useTranslation } from "react-i18next";
import { useAppTheme } from "../contexts/themeContext";
import {OnboardingGradients} from "../config/Gradients";
import { isChristmasCampaignActive } from "../config/christmas";
import ChristmasOnboarding from "../components/christmas/ChristmasOnboarding";

function Onboarding(props: { navigation: any }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const { t } = useTranslation();
  const { theme } = useAppTheme();
  // Evaluated once per mount so the layout can't switch mid-onboarding.
  const isChristmas = useRef(isChristmasCampaignActive()).current;

  useEffect(() => {
    console.log(i18n.isInitialized);
  }, []);

  const onboardingData = [
    isChristmas
      ? {
          image: Icons.onBoarding1,
          title: `${t("onBoarding.onBoarding1.Title")}`,
          description: `${t("onBoarding.xmas.onBoarding1Desc")}`,
          tag: `${t("onBoarding.xmas.tag")}`,
          lottie: require("../../assets/lottie/christmas-onboarding-1.json"),
          // Frames 0–30 are a build-in intro (frame 0 is empty): play it once,
          // then loop the finished scene.
          loopFrom: 31,
          loopTo: 450,
        }
      : {
          image: Icons.onBoarding1,
          title: `${t("onBoarding.onBoarding1.Title")}`,
          description: `${t("onBoarding.onBoarding1.Desc")}`,
          lottie: require("../../assets/lottie/firstv2.json"),
        },

    isChristmas
      ? {
          image: Icons.onBoarding1,
          title: `${t("onBoarding.onBoarding2.Title")}`,
          description: `${t("onBoarding.xmas.onBoarding2Desc")}`,
          // Full scene from frame 0 and loops seamlessly — plain loop.
          lottie: require("../../assets/lottie/christmas-onboarding-2.json"),
        }
      : {
          image: Icons.onBoarding1,
          title: `${t("onBoarding.onBoarding2.Title")}`,
          description: `${t("onBoarding.onBoarding2.Desc")}`,
          lottie: require("../../assets/lottie/OnBoarding1.json"),
        },
    isChristmas
      ? {
          image: Icons.onBoarding1,
          title: `${t("onBoarding.onBoarding3.Title")}`,
          description: `${t("onBoarding.xmas.onBoarding3Desc")}`,
          // 750 × 500 landscape scene; padded like the other slides.
          lottie: require("../../assets/lottie/christmas-onboarding-3.json"),
          aspectRatio: 750 / 500,
        }
      : {
          image: Icons.onBoarding1,
          title: `${t("onBoarding.onBoarding3.Title")}`,
          description: `${t("onBoarding.onBoarding3.Desc")}`,
          lottie: require("../../assets/lottie/chatMob.json"),
        },
    isChristmas
      ? {
          image: Icons.onBoarding2,
          title: `${t("onBoarding.onBoarding4.Title")}`,
          description: `${t("onBoarding.onBoarding4.Desc")}`,
          tag: `${t("founderIntro.badge")}`,
          tagTone: "gold" as const,
          // 750 × 500 landscape scene; padded like the other slides.
          lottie: require("../../assets/lottie/christmas-onboarding-4.json"),
          aspectRatio: 750 / 500,
        }
      : {
          image: Icons.onBoarding2,
          title: `${t("onBoarding.onBoarding4.Title")}`,
          description: `${t("onBoarding.onBoarding4.Desc")}`,
          lottie: require("../../assets/lottie/gift2.json"),
        },
    // TODO: slide 5 (subscription) hidden for now; restore when its new design is ready.
    // {
    //   image: Icons.onBoarding3,
    //   title: `${t("onBoarding.onBoarding5.Title")}`,
    //   description: `${t("onBoarding.onBoarding5.Desc")}`,
    //   lottie: require("../../assets/lottie/pay1.json"),
    // },
  ];

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, []);

  const isAnimatingSlide = useRef(false);

  // Fade the current slide out, swap, fade the next one in (native driver).
  const goToSlide = (index: number) => {
    if (index === activeIndex || isAnimatingSlide.current) return;
    // Christmas layout runs its own crossfade/slide + staggered text, so it
    // switches immediately (no fade-to-blank in between).
    if (isChristmas) {
      setActiveIndex(index);
      return;
    }
    isAnimatingSlide.current = true;
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      setActiveIndex(index);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }).start(() => {
        isAnimatingSlide.current = false;
      });
    });
  };

  const handleNext = () => {
    if (activeIndex < onboardingData.length - 1) {
      goToSlide(activeIndex + 1);
    } else {
      props.navigation.navigate("Login");
    }
    SecureStore.setItemAsync("onboard", "1");
  };

  const handleDotPress = (index: number) => {
    goToSlide(index);
  };

  const renderDots = () => {
    return onboardingData.map((_, index) => (
      <TouchableOpacity
        onPress={() => handleDotPress(index)}
        key={index}
        activeOpacity={0.8}
        style={{
          marginHorizontal: RFPercentage(0.3),
          width: index === activeIndex ? RFPercentage(3) : RFPercentage(0.9),
          height: RFPercentage(0.9),
          backgroundColor: index === activeIndex ? theme.primary : theme.stroke,
          borderRadius: RFPercentage(20),
        }}
      />
    ));
  };

  const { lottie, title, description } = onboardingData[activeIndex];

  const buttonScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(buttonScale, {
      toValue: 1 + activeIndex * 0.1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [activeIndex]);

  if (isChristmas) {
    const isLast = activeIndex === onboardingData.length - 1;
    return (
      <ChristmasOnboarding
        slides={onboardingData}
        activeIndex={activeIndex}
        fadeAnim={fadeAnim}
        isDark={theme.mode === "dark"}
        skipLabel={t("buttons.skip")}
        nextLabel={isLast ? t("buttons.start") : t("buttons.next")}
        onNext={handleNext}
        onSkip={() => props.navigation.navigate("Login")}
        onDotPress={handleDotPress}
      />
    );
  }

  return (
    <Screen style={[styles.screen, { backgroundColor: theme.white }]}>
      {/* Top Left Mesh Gradient */}
      <LinearGradient
        colors={OnboardingGradients.meshTopLeft}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        locations={[0, 0.2, 0.4, 0.6, 0.8, 1]}
        style={styles.meshGradientTopLeft}
      />

      {/* Bottom Right Mesh Gradient */}
      <LinearGradient
        colors={OnboardingGradients.meshBottomRight}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        locations={[0, 0.2, 0.4, 0.6, 0.8, 1]}
        style={styles.meshGradientBottomRight}
      />

      <StatusBar
        barStyle={theme.mode === "dark" ? "light-content" : "dark-content"}
        backgroundColor={"transparent"}
        translucent={true}
      />
      <Image
        style={theme.mode === "dark" ? styles.darkImg : styles.img}
        source={theme.mode === "dark" ? Icons.dark_logo : Icons.logo}
      />

      {/* Body */}
      <Animated.View
        style={{
          width: "90%",
          alignItems: "center",
          justifyContent: "center",
          opacity: fadeAnim,
          transform: [
            {
              scale: fadeAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.95, 1],
              }),
            },
          ],
        }}
      >
        <LottieView
          source={lottie}
          autoPlay
          loop
          style={{
            width: RFPercentage(40),
            height: activeIndex === 2 ? RFPercentage(34) : RFPercentage(40),
          }}
        />

        <View style={styles.view}>
          <View style={styles.wrapper}>
            <Text style={[styles.title, { color: theme.heading }]}>
              {title}
            </Text>
          </View>

          <View style={styles.wrapper2}>
            <Text style={[styles.desc, { color: theme.desc }]}>
              {description}
            </Text>
          </View>

          <View style={styles.dot}>{renderDots()}</View>
        </View>
      </Animated.View>

      {/* Buttons */}
      <View style={styles.buttonWrapper}>
        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.skip}
          onPress={() => props.navigation.navigate("Login")}
        >
          <Text style={[styles.skipText, { color: theme.skip }]}>{`${t(
            "buttons.skip"
          )}`}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleNext}
          style={styles.nextContainer}
        >
          <LinearGradient
            colors={[Colors.primary, Colors.success2]}
            start={{ x: 0, y: 1 }}
            end={{ x: 1, y: 0 }}
            style={styles.gradient}
          >
            <Feather
              name="arrow-right"
              size={RFPercentage(3.5)}
              color={theme.pureWhite}
            />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: "flex-start",
    alignItems: "center",
    backgroundColor: Colors.white,
    overflow: "hidden",
  },
  meshGradientTopLeft: {
    position: "absolute",
    top: -RFPercentage(28),
    left: -RFPercentage(20),
    width: RFPercentage(50),
    height: RFPercentage(50),
    borderRadius: RFPercentage(25),
    opacity: 0.1,
    transform: [{ rotate: "45deg" }],
  },
  meshGradientBottomRight: {
    position: "absolute",
    bottom: -RFPercentage(28),
    right: -RFPercentage(20),
    width: RFPercentage(50),
    height: RFPercentage(50),
    borderRadius: RFPercentage(25),
    opacity: 0.1,
    transform: [{ rotate: "45deg" }],
  },
  nextContainer: {
    width: RFPercentage(8),
    height: RFPercentage(8),
    borderRadius: RFPercentage(100),
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
    position: "absolute",
    right: 0,
  },
  darkImg: {
    width: RFPercentage(20),
    height: RFPercentage(10.6),
    marginTop: Platform.OS === "ios" ? RFPercentage(3.5) : RFPercentage(9),
  },
  img: {
    width: RFPercentage(6.5),
    height: RFPercentage(9.5),
    marginTop: Platform.OS === "ios" ? RFPercentage(3.5) : RFPercentage(9),
  },
  wrapper: { width: "90%", justifyContent: "center", alignItems: "center" },
  title: {
    textAlign: "center",
    marginTop: RFPercentage(2),
    color: Colors.heading,
    fontSize: RFPercentage(2.4),
    fontFamily: "Poppins_600SemiBold",
  },
  wrapper2: {
    width: "75%",
    justifyContent: "center",
    alignItems: "center",
    marginTop: RFPercentage(0.5),
  },
  desc: {
    lineHeight: RFPercentage(2.7),
    textAlign: "center",
    color: Colors.desc,
    fontSize: RFPercentage(1.7),
    fontFamily: "Poppins_400Regular",
  },
  dot: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: RFPercentage(2),
  },
  buttonWrapper: {
    position: "absolute",
    bottom: RFPercentage(10),
    width: "90%",
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
    flexDirection: "row",
  },
  skip: { position: "absolute", left: RFPercentage(1) },
  skipText: {
    color: Colors.skip,
    fontSize: RFPercentage(2.1),
    fontFamily: "Poppins_500Medium",
  },
  gradient: {
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
    height: "100%",
  },
  gradientText: {
    color: Colors.white,
    fontSize: RFPercentage(1.9),
    fontFamily: "Poppins_500Medium",
  },
  body: {
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
    marginTop: RFPercentage(-3),
  },
  view: { alignItems: "center", justifyContent: "center" },
});

export default Onboarding;

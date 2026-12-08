import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { RFPercentage } from "react-native-responsive-fontsize";
import LottieView from "lottie-react-native";
import { useTranslation } from "react-i18next";
import {
  NavigationProp,
  ParamListBase,
  useNavigation,
} from "@react-navigation/native";
import { useUser } from "../../contexts/user.context";
import {
  CHRISTMAS_YEARLY_PLAN,
  ChristmasColors,
  isChristmasYearlyDealActive,
} from "../../config/christmas";
import {
  formatPrice,
  getDealLastDayLabel,
  getUserCurrency,
  getYearlyDealView,
} from "./christmasPricing";

const TREE = require("../../../assets/lottie/christmas-tree-2.json");

const ChristmasDealCard: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { userData } = useUser();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();

  const currentPlan =
    userData?.planType || userData?.subscription?.planInterval || "free";
  // Yearly users already have it; after the deal's last day there's no deal.
  if (
    currentPlan === "yearly" ||
    currentPlan === CHRISTMAS_YEARLY_PLAN ||
    !isChristmasYearlyDealActive()
  )
    return null;

  const currency = getUserCurrency();
  const deal = getYearlyDealView(currency);

  const tag = t("home.xmas.dealTag");
  const title = t("home.xmas.dealTitle", { price: deal.dealPrice });
  const subtitle = t("home.xmas.dealSub", {
    price: formatPrice(deal.yearlyAmount, currency),
    date: getDealLastDayLabel(i18n.language),
  });

  const onPress = () =>
    navigation.navigate(
      currentPlan === "monthly" ? "UpgradePlan" : "SubscriptionV2",
    );

  return (
    <View style={styles.card}>
      <View style={styles.text}>
        <View style={styles.tag}>
          <Text style={styles.tagText} numberOfLines={1}>
            {tag}
          </Text>
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <TouchableOpacity
          onPress={onPress}
          activeOpacity={0.85}
          accessibilityRole="button"
          style={styles.cta}
        >
          <Text style={styles.ctaText}>{t("home.xmas.dealCta")}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.treeWrap} pointerEvents="none">
        <LottieView
          source={TREE}
          autoPlay
          loop
          resizeMode="contain"
          style={styles.tree}
        />
      </View>
    </View>
  );
};

const TREE_SIZE = RFPercentage(25);

const styles = StyleSheet.create({
  card: {
    marginHorizontal: RFPercentage(2.4),
    marginTop: RFPercentage(2.4),
    borderRadius: RFPercentage(2.8),
    backgroundColor: ChristmasColors.night,
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
    minHeight: RFPercentage(22),
  },
  text: {
    flex: 1,
    paddingVertical: RFPercentage(2.6),
    paddingLeft: RFPercentage(2.6),
    paddingRight: RFPercentage(1),
    zIndex: 1,
  },
  tag: {
    alignSelf: "flex-start",
    backgroundColor: ChristmasColors.berry,
    borderRadius: 999,
    paddingHorizontal: RFPercentage(1.4),
    paddingVertical: RFPercentage(0.35),
  },
  tagText: {
    color: ChristmasColors.white,
    fontSize: RFPercentage(1.3),
    fontFamily: "Poppins_600SemiBold",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  title: {
    marginTop: RFPercentage(1.2),
    color: ChristmasColors.white,
    fontSize: RFPercentage(2.3),
    lineHeight: RFPercentage(3.1),
    fontFamily: "Poppins_600SemiBold",
  },
  subtitle: {
    marginTop: RFPercentage(0.4),
    color: ChristmasColors.onNavy,
    fontSize: RFPercentage(1.6),
    fontFamily: "Poppins_400Regular",
  },
  cta: {
    alignSelf: "flex-start",
    marginTop: RFPercentage(1.8),
    backgroundColor: ChristmasColors.white,
    borderRadius: RFPercentage(1.4),
    paddingHorizontal: RFPercentage(2.2),
    paddingVertical: RFPercentage(1.1),
  },
  ctaText: {
    color: ChristmasColors.navy,
    fontSize: RFPercentage(1.75),
    fontFamily: "Poppins_600SemiBold",
  },
  treeWrap: {
    width: TREE_SIZE * 0.55,
    alignSelf: "stretch",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  tree: {
    width: TREE_SIZE,
    height: TREE_SIZE,
    marginBottom: -TREE_SIZE * 0.08,
  },
});

export default ChristmasDealCard;

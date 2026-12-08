import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { RFPercentage } from "react-native-responsive-fontsize";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTranslation } from "react-i18next";
import {
  NavigationProp,
  ParamListBase,
  useNavigation,
} from "@react-navigation/native";
import { useUser } from "../../contexts/user.context";
import {
  CHRISTMAS_YEARLY_DEAL,
  CHRISTMAS_YEARLY_PLAN,
  ChristmasColors,
  isChristmasYearlyDealActive,
} from "../../config/christmas";
import {
  getFounderDaysRemaining,
  hasFounderBadge,
  isFounderActive,
} from "../../services/Founder.service";
import {
  formatPrice,
  getDealLastDayLabel,
  getUserCurrency,
} from "./christmasPricing";

/**
 * Profile: "Keep Buez after your Founder days" — Christmas Yearly deal for
 * founders. Hidden for non-founders, yearly subscribers and after the deal.
 * Monthly subscribers go to UpgradePlan, everyone else to SubscriptionV2.
 */
const ChristmasFounderUpgradeCard: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { userData } = useUser();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();

  const plan =
    userData?.planType || userData?.subscription?.planInterval || "free";
  if (
    !hasFounderBadge(userData) ||
    plan === "yearly" ||
    plan === CHRISTMAS_YEARLY_PLAN ||
    !isChristmasYearlyDealActive()
  ) {
    return null;
  }

  const currency = getUserCurrency();
  const price =
    CHRISTMAS_YEARLY_DEAL.firstYearPrice[currency] ??
    CHRISTMAS_YEARLY_DEAL.firstYearPrice.USD;

  // Still inside the free Founder days → buying converts the Founder plan.
  const founderActive = isFounderActive(userData);
  const founderDaysLeft = getFounderDaysRemaining(userData);

  const onPress = () =>
    navigation.navigate(plan === "monthly" ? "UpgradePlan" : "SubscriptionV2");

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.88}
      accessibilityRole="button"
      style={styles.card}
    >
      <View style={styles.gift}>
        <Ionicons
          name="gift"
          size={RFPercentage(4.4)}
          color={ChristmasColors.berry}
        />
      </View>
      <View style={styles.text}>
        <Text style={styles.title}>
          {founderActive
            ? t("profile.xmas.founderConvertTitle")
            : t("profile.xmas.founderTitle")}
        </Text>
        <Text style={styles.sub}>
          {t(
            founderActive
              ? "profile.xmas.founderConvertSub"
              : "profile.xmas.founderSub",
            {
              price: formatPrice(price, currency),
              date: getDealLastDayLabel(i18n.language),
              count: founderDaysLeft,
            },
          )}
        </Text>
      </View>
      <View style={styles.arrow}>
        <Ionicons
          name="chevron-forward"
          size={RFPercentage(2.4)}
          color={ChristmasColors.navy}
        />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: RFPercentage(2),
    marginTop: RFPercentage(2.5),
    backgroundColor: ChristmasColors.navy,
    borderRadius: RFPercentage(2.4),
    padding: RFPercentage(2),
    flexDirection: "row",
    alignItems: "center",
    gap: RFPercentage(1.6),
  },
  gift: {
    width: RFPercentage(6),
    alignItems: "center",
    justifyContent: "center",
  },
  text: { flex: 1 },
  title: {
    color: ChristmasColors.white,
    fontSize: RFPercentage(1.95),
    lineHeight: RFPercentage(2.7),
    fontFamily: "Poppins_600SemiBold",
  },
  sub: {
    marginTop: RFPercentage(0.4),
    color: ChristmasColors.onNavy,
    fontSize: RFPercentage(1.55),
    fontFamily: "Poppins_400Regular",
  },
  arrow: {
    width: RFPercentage(5.6),
    height: RFPercentage(5.6),
    borderRadius: RFPercentage(1.6),
    backgroundColor: ChristmasColors.white,
    alignItems: "center",
    justifyContent: "center",
  },
});

export default ChristmasFounderUpgradeCard;

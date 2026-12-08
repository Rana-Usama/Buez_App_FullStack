import React, { useEffect, useRef } from "react";
import {
  Animated,
  BackHandler,
  Easing,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RFPercentage } from "react-native-responsive-fontsize";
import { useTranslation } from "react-i18next";
import {
  CHRISTMAS_YEARLY_DEAL,
  ChristmasColors,
  isChristmasYearlyDealActive,
} from "../config/christmas";
import {
  getIntroMonthlyAmount,
  getPlanAmount,
  INTRO_MONTHS,
  parseSubscriptionDate,
} from "../config/subscriptionPricing";
import {
  formatPrice,
  getUserCurrency,
} from "../components/christmas/christmasPricing";
import SnowfallOverlay from "../components/christmas/SnowfallOverlay";
import AnimatedGift from "../components/christmas/AnimatedGift";

type Params = {
  plan?: "monthly" | "yearly";
  /** Where the purchase flow would have gone next (InterestSelection / TabNavigator). */
  next?: "InterestSelection" | "TabNavigator";
  /** An active founder's Founder plan was converted into Christmas Yearly. */
  founderConverted?: boolean;
  /** Stripe currentPeriodEnd (ISO) from the purchase response, if returned. */
  renewalAt?: string | null;
};

/**
 * Christmas purchase success. Shown after a successful payment during the
 * campaign (SubscriptionV2 / UpgradePlan), then continues to the screen the
 * flow would have opened anyway.
 */
export default function ChristmasPurchaseSuccess({ navigation, route }: any) {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const {
    plan = "yearly",
    next = "TabNavigator",
    founderConverted = false,
    renewalAt = null,
  }: Params = route?.params || {};

  // ── Copy (prices from config/subscriptionPricing + the Christmas deal) ──
  const currency = getUserCurrency();
  const locale = i18n.language?.startsWith("en") ? "en-GB" : i18n.language;
  // Prefer the period end Stripe actually set; estimate only as a fallback.
  const renewal = parseSubscriptionDate(renewalAt) ?? new Date();
  if (!parseSubscriptionDate(renewalAt)) {
    if (plan === "yearly") renewal.setFullYear(renewal.getFullYear() + 1);
    else renewal.setMonth(renewal.getMonth() + 1);
  }
  let renewalLabel: string;
  try {
    renewalLabel = new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(renewal);
  } catch {
    renewalLabel = renewal.toLocaleDateString();
  }
  const yearlyAmount = getPlanAmount("yearly", currency);
  const dealAmount =
    CHRISTMAS_YEARLY_DEAL.firstYearPrice[currency] ??
    CHRISTMAS_YEARLY_DEAL.firstYearPrice.USD;

  const detail =
    plan === "monthly"
      ? t("purchaseSuccess.xmas.monthly", {
          intro: formatPrice(getIntroMonthlyAmount(currency), currency),
          months: INTRO_MONTHS,
          regular: formatPrice(getPlanAmount("monthly", currency), currency),
        })
      : isChristmasYearlyDealActive()
        ? t("purchaseSuccess.xmas.yearlyDeal", {
            price: formatPrice(dealAmount, currency),
            regular: formatPrice(yearlyAmount, currency),
            date: renewalLabel,
          })
        : t("purchaseSuccess.xmas.yearly", {
            regular: formatPrice(yearlyAmount, currency),
            date: renewalLabel,
          });

  // ── Leaving: reset the stack so Back never returns to the payment
  // screens (SubscriptionV2 / UpgradePlan) or this success screen ──
  const goNext = () =>
    navigation.reset({ index: 0, routes: [{ name: next }] });
  const postHolidayTask = () => {
    if (next === "InterestSelection") {
      // New subscribers still pick interests first; PostRequest opens after.
      navigation.reset({
        index: 0,
        routes: [
          { name: "InterestSelection", params: { thenOpen: "PostRequest" } },
        ],
      });
    } else {
      navigation.reset({
        index: 1,
        routes: [{ name: "TabNavigator" }, { name: "PostRequest" }],
      });
    }
  };

  // Android back = continue (never back into the payment sheet).
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      goNext();
      return true;
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Text + buttons fade/rise in after the gift has popped.
  const content = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(content, {
      toValue: 1,
      duration: 500,
      delay: 650,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [content]);
  const contentStyle = useRef({
    opacity: content,
    transform: [
      {
        translateY: content.interpolate({
          inputRange: [0, 1],
          outputRange: [RFPercentage(2), 0],
        }),
      },
    ],
  }).current;

  return (
    <View style={styles.screen}>
      <StatusBar
        barStyle="light-content"
        backgroundColor="transparent"
        translucent
      />

      <ScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + RFPercentage(6),
            paddingBottom: Math.max(insets.bottom, RFPercentage(2.5)),
          },
        ]}
      >
        <View style={styles.hero}>
          <AnimatedGift size={RFPercentage(30)} />
        </View>

        <Animated.View style={[styles.copy, contentStyle]}>
          <Text style={styles.tag}>{t("purchaseSuccess.xmas.tag")}</Text>
          <Text style={styles.title}>{t("purchaseSuccess.xmas.title")}</Text>
          <Text style={styles.detail}>{detail}</Text>
          {founderConverted && (
            <Text style={styles.founderLine}>
              {t("purchaseSuccess.xmas.founderConverted")}
            </Text>
          )}
        </Animated.View>

        <Animated.View style={[styles.actions, contentStyle]}>
          <TouchableOpacity
            onPress={goNext}
            activeOpacity={0.88}
            accessibilityRole="button"
            style={styles.primary}
          >
            <Text style={styles.primaryText}>
              {t("purchaseSuccess.xmas.cta")}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={postHolidayTask}
            activeOpacity={0.8}
            accessibilityRole="button"
            style={styles.secondary}
          >
            <Text style={styles.secondaryText}>
              {t("purchaseSuccess.xmas.post")}
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>

      {/* Falling snow over everything; never captures touches */}
      <SnowfallOverlay background="dark" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ChristmasColors.navy },
  content: {
    flexGrow: 1,
    paddingHorizontal: RFPercentage(3),
  },
  hero: { alignItems: "center" },
  copy: { alignItems: "center", marginTop: RFPercentage(4) },
  tag: {
    color: ChristmasColors.gold,
    fontSize: RFPercentage(1.6),
    fontFamily: "Poppins_600SemiBold",
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  title: {
    marginTop: RFPercentage(1.6),
    color: ChristmasColors.white,
    fontSize: RFPercentage(2.8),
    lineHeight: RFPercentage(3.8),
    fontFamily: "Poppins_600SemiBold",
    textAlign: "center",
  },
  detail: {
    marginTop: RFPercentage(1.2),
    color: ChristmasColors.onNavy,
    fontSize: RFPercentage(1.7),
    lineHeight: RFPercentage(2.6),
    fontFamily: "Poppins_400Regular",
    textAlign: "center",
  },
  founderLine: {
    marginTop: RFPercentage(1.2),
    color: ChristmasColors.gold,
    fontSize: RFPercentage(1.65),
    lineHeight: RFPercentage(2.5),
    fontFamily: "Poppins_500Medium",
    textAlign: "center",
  },
  actions: {
    marginTop: "auto",
    paddingTop: RFPercentage(4),
    gap: RFPercentage(1.6),
  },
  primary: {
    height: RFPercentage(6.8),
    borderRadius: RFPercentage(2),
    backgroundColor: ChristmasColors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: {
    color: ChristmasColors.navy,
    fontSize: RFPercentage(2),
    fontFamily: "Poppins_600SemiBold",
  },
  secondary: {
    height: RFPercentage(6.8),
    borderRadius: RFPercentage(2),
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryText: {
    color: ChristmasColors.white,
    fontSize: RFPercentage(2),
    fontFamily: "Poppins_600SemiBold",
  },
});

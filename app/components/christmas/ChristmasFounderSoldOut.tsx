import React, { useEffect, useRef } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as Localization from "expo-localization";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RFPercentage } from "react-native-responsive-fontsize";
import LottieView from "lottie-react-native";
import { useTranslation } from "react-i18next";
import { Icons } from "../../config/theme";
import {
  CHRISTMAS_YEARLY_DEAL,
  ChristmasColors,
  isChristmasYearlyDealActive,
} from "../../config/christmas";
import {
  getIntroMonthlyAmount,
  getPlanAmount,
  getRegularYearlyEquivalent,
  getYearlySavings,
  INTRO_MONTHS,
  PlanCurrency,
} from "../../config/subscriptionPricing";
import { formatCurrency, getCurrencyFromLocale } from "../../utils/getCurrency";
import SnowfallOverlay from "./SnowfallOverlay";

const TREE = require("../../../assets/lottie/christmas-tree.json");
const TREE_RATIO = 737 / 1005; // composition w / h
const BADGE_RATIO = 653 / 616; // christmas-founder.png w / h
const CONTENT_MAX_WIDTH = 560;

const C = {
  bg: ChristmasColors.night,
  title: ChristmasColors.white,
  body: ChristmasColors.onNavy,
  cardBg: "rgba(255,255,255,0.06)",
  cardBorder: "rgba(255,255,255,0.12)",
  cardBorderFeatured: "rgba(255,255,255,0.85)",
  savePillBg: ChristmasColors.pineTintDark,
  savePillText: ChristmasColors.pineOnDark,
};

/** "$79.00" → "$79"; keeps cents when there are any ("$3.90"). */
const formatPrice = (amount: number, currency: string) => {
  const text = formatCurrency(amount, currency) as string;
  return Number.isInteger(amount) ? text.replace(/[.,]00(?!\d)/, "") : text;
};

type Props = {
  busy: boolean;
  onContinue: () => void;
};

/**
 * Christmas sold-out state for FounderIntro: Founder badge with a Christmas
 * tree behind it, and the Christmas pricing (yearly deal + monthly intro).
 * Presentational — the screen owns navigation and the intro flag.
 */
const ChristmasFounderSoldOut: React.FC<Props> = ({ busy, onContinue }) => {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();

  // ── Pricing (single source of truth: config/subscriptionPricing.ts) ──
  const currency = getCurrencyFromLocale(Localization.locale) as PlanCurrency;
  const yearlyAmount = getPlanAmount("yearly", currency);
  const monthlyAmount = getPlanAmount("monthly", currency);
  const introAmount = getIntroMonthlyAmount(currency);

  const dealOn = isChristmasYearlyDealActive();
  const dealAmount =
    CHRISTMAS_YEARLY_DEAL.firstYearPrice[currency] ??
    CHRISTMAS_YEARLY_DEAL.firstYearPrice.USD;

  // Deal on: $79 struck → $59 first year. Deal off: current yearly plan,
  // compared against 12 × standard monthly (same claim as SubscriptionV2).
  const yearlyStruck = dealOn
    ? formatPrice(yearlyAmount, currency)
    : formatPrice(getRegularYearlyEquivalent(currency), currency);
  const yearlyPrice = formatPrice(dealOn ? dealAmount : yearlyAmount, currency);
  const savePercent = dealOn
    ? Math.round((1 - dealAmount / yearlyAmount) * 100)
    : Math.round(getYearlySavings(currency).percentage);

  // Last campaign day (endsAt is the exclusive midnight after it).
  // Deal's last day, day-first like the design ("20 Jan").
  const lastDay = new Date(CHRISTMAS_YEARLY_DEAL.endsAt.getTime() - 1);
  let endsLabel: string;
  try {
    const dateLocale = i18n.language?.startsWith("en")
      ? "en-GB"
      : i18n.language;
    endsLabel = new Intl.DateTimeFormat(dateLocale, {
      day: "numeric",
      month: "short",
    }).format(lastDay);
  } catch {
    endsLabel = `${lastDay.getDate()}.${lastDay.getMonth() + 1}.`;
  }

  const footerPaddingBottom = Math.max(
    insets.bottom + RFPercentage(1.5),
    RFPercentage(3),
  );

  // ── Entrance ──
  const heroAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.spring(heroAnim, {
        toValue: 1,
        tension: 60,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.timing(contentAnim, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [heroAnim, contentAnim]);

  const badgeWidth = RFPercentage(19);
  const badgeHeight = badgeWidth / BADGE_RATIO;
  const treeHeight = RFPercentage(21);
  const treeWidth = treeHeight * TREE_RATIO;

  return (
    <View style={[styles.screen, { backgroundColor: C.bg }]}>
      <StatusBar
        barStyle="light-content"
        backgroundColor="transparent"
        translucent
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + RFPercentage(4),
            paddingBottom: RFPercentage(14) + insets.bottom,
          },
        ]}
      >
        <View style={styles.contentWrap}>
          {/* ── Hero: tree behind the Founder badge ── */}
          <Animated.View
            style={[
              styles.hero,
              {
                height: Math.max(badgeHeight, treeHeight),
                opacity: heroAnim,
                transform: [
                  {
                    scale: heroAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.9, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            <View
              pointerEvents="none"
              style={[
                styles.tree,
                {
                  width: treeWidth,
                  height: treeHeight,
                  // Tree peeks out from behind the badge's right side (mockup).
                  marginLeft: badgeWidth * 0.12,
                },
              ]}
            >
              <LottieView
                source={TREE}
                autoPlay
                loop
                resizeMode="contain"
                style={{ width: treeWidth, height: treeHeight }}
              />
            </View>
            <Image
              source={Icons.christmasFounder}
              resizeMode="contain"
              style={{ width: badgeWidth, height: badgeHeight }}
              accessibilityLabel="Founder"
            />
          </Animated.View>

          <Animated.View style={{ opacity: contentAnim }}>
            <Text style={styles.title}>{t("founderIntro.soldOutTitle")}</Text>
            <Text style={styles.subtitle}>
              {t("founderIntro.xmas.soldOutDesc")}
            </Text>

            {/* ── Yearly (featured) ── */}
            <View style={[styles.card, styles.cardFeatured]}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>
                  {dealOn
                    ? t("founderIntro.xmas.yearlyDealTitle")
                    : t("subscriptionV2.yearly")}
                </Text>
                {savePercent > 0 && (
                  <View style={styles.savePill}>
                    <Text style={styles.savePillText}>
                      {t("subscriptionV2.saveLabel", { percent: savePercent })}
                    </Text>
                  </View>
                )}
              </View>
              <View style={styles.priceRow}>
                <Text style={styles.struck}>{yearlyStruck}</Text>
                <Text style={styles.price}>{yearlyPrice}</Text>
                <Text style={styles.priceSuffix}>
                  {dealOn
                    ? t("founderIntro.xmas.firstYear")
                    : t("founderIntro.xmas.perYear")}
                </Text>
              </View>
              {dealOn && (
                <Text style={styles.cardNote}>
                  {t("founderIntro.xmas.thenYearly", {
                    price: String(yearlyAmount), // bare number, as in the design
                    date: endsLabel,
                  })}
                </Text>
              )}
            </View>

            {/* ── Monthly ── */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                {t("subscriptionV2.monthly")}
              </Text>
              <View style={styles.priceRow}>
                <Text style={styles.price}>
                  {formatPrice(introAmount, currency)}
                </Text>
                <Text style={styles.priceSuffix}>
                  {t("founderIntro.xmas.perMonthIntro", {
                    months: INTRO_MONTHS,
                  })}
                </Text>
              </View>
              <Text style={styles.cardNote}>
                {t("subscriptionV2.thenAfter", {
                  price: formatPrice(monthlyAmount, currency),
                })}
              </Text>
            </View>
          </Animated.View>
        </View>
      </ScrollView>

      {/* ── Footer CTA ── */}
      <View
        style={[
          styles.footer,
          { backgroundColor: C.bg, paddingBottom: footerPaddingBottom },
        ]}
      >
        <TouchableOpacity
          onPress={onContinue}
          disabled={busy}
          activeOpacity={0.88}
          accessibilityRole="button"
          style={styles.cta}
        >
          {busy ? (
            <ActivityIndicator size="small" color={ChristmasColors.navy} />
          ) : (
            <Text style={styles.ctaText}>
              {dealOn
                ? t("founderIntro.xmas.cta")
                : t("founderIntro.soldOutCta")}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Falling snow over the whole screen; never captures touches */}
      <SnowfallOverlay background="dark" />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { alignItems: "center" },
  contentWrap: {
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    paddingHorizontal: RFPercentage(2.8),
  },
  hero: {
    alignItems: "center",
    justifyContent: "flex-end",
    right: "5%",
  },
  tree: {
    position: "absolute",
    bottom: 0,
    left: "45%",
  },
  title: {
    marginTop: RFPercentage(3),
    color: C.title,
    fontSize: RFPercentage(2.6),
    lineHeight: RFPercentage(3.2),
    fontFamily: "Poppins_700Bold",
    textAlign: "center",
  },
  subtitle: {
    marginTop: RFPercentage(1.2),
    color: C.body,
    fontSize: RFPercentage(1.9),
    lineHeight: RFPercentage(2.8),
    fontFamily: "Poppins_400Regular",
    textAlign: "center",
  },
  card: {
    marginTop: RFPercentage(2),
    padding: RFPercentage(2.2),
    borderRadius: RFPercentage(2.4),
    borderWidth: 1,
    borderColor: C.cardBorder,
    backgroundColor: C.cardBg,
  },
  cardFeatured: {
    marginTop: RFPercentage(3.5),
    borderColor: C.cardBorderFeatured,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTitle: {
    color: C.title,
    fontSize: RFPercentage(2.1),
    fontFamily: "Poppins_600SemiBold",
  },
  savePill: {
    backgroundColor: C.savePillBg,
    borderRadius: 999,
    paddingHorizontal: RFPercentage(1.2),
    paddingVertical: RFPercentage(0.3),
  },
  savePillText: {
    color: C.savePillText,
    fontSize: RFPercentage(1.5),
    fontFamily: "Poppins_600SemiBold",
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "wrap",
    marginTop: RFPercentage(1.6),
  },
  struck: {
    color: C.body,
    opacity: 0.7,
    fontSize: RFPercentage(2),
    fontFamily: "Poppins_400Regular",
    textDecorationLine: "line-through",
    marginRight: RFPercentage(1),
  },
  price: {
    color: C.title,
    fontSize: RFPercentage(3.3),
    fontFamily: "Poppins_700Bold",
    marginRight: RFPercentage(0.8),
  },
  priceSuffix: {
    color: C.body,
    opacity: 0.8,
    fontSize: RFPercentage(1.8),
    fontFamily: "Poppins_400Regular",
  },
  cardNote: {
    marginTop: RFPercentage(0.8),
    color: C.body,
    opacity: 0.7,
    fontSize: RFPercentage(1.45),
    fontFamily: "Poppins_400Regular",
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: RFPercentage(1.6),
    paddingHorizontal: RFPercentage(2.8),
    alignItems: "center",
  },
  cta: {
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    height: RFPercentage(7),
    borderRadius: RFPercentage(2.2),
    backgroundColor: ChristmasColors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaText: {
    color: ChristmasColors.navy,
    fontSize: RFPercentage(2.1),
    fontFamily: "Poppins_600SemiBold",
  },
});

export default ChristmasFounderSoldOut;

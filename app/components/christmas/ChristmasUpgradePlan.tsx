import React from "react";
import {
  ActivityIndicator,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RFPercentage } from "react-native-responsive-fontsize";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTranslation } from "react-i18next";
import { CHRISTMAS_YEARLY_DEAL, ChristmasColors } from "../../config/christmas";
import {
  getRegularYearlyEquivalent,
  PlanCurrency,
} from "../../config/subscriptionPricing";
import {
  formatPrice,
  getDealLastDayLabel,
  getUserCurrency,
  getYearlyDealView,
} from "./christmasPricing";
import SnowfallOverlay from "./SnowfallOverlay";

const CONTENT_MAX_WIDTH = 560;

type Props = {
  /** What this monthly subscriber is billed now, formatted ("$7.90"). */
  monthlyPrice: string;
  onUpgrade: () => void;
  onBack: () => void;
  loading: boolean;
  isDark: boolean;
  /**
   * Currency the subscriber is billed in (the upgrade keeps the
   * subscription's currency). Falls back to the device-locale currency.
   */
  billingCurrency?: string | null;
};

/**
 * Christmas layout for UpgradePlan (monthly → Christmas Yearly). Shown while
 * the campaign and the $59 deal run. Presentational: the Stripe flow stays in
 * the screen and is passed in as `onUpgrade`.
 */
const ChristmasUpgradePlan: React.FC<Props> = ({
  monthlyPrice,
  onUpgrade,
  onBack,
  loading,
  isDark,
  billingCurrency,
}) => {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width, height: screenHeight } = useWindowDimensions();

  const billed = billingCurrency?.toUpperCase();
  const currency: PlanCurrency =
    billed === "USD" || billed === "EUR" || billed === "CHF"
      ? billed
      : getUserCurrency();
  const money = (amount: number) => formatPrice(amount, currency);
  const deal = getYearlyDealView(currency);
  const dealAmount: number =
    CHRISTMAS_YEARLY_DEAL.firstYearPrice[currency] ??
    CHRISTMAS_YEARLY_DEAL.firstYearPrice.USD;
  // Design baseline: a year of the standard monthly price (12 × 7.90).
  const monthlyPerYear = getRegularYearlyEquivalent(currency);
  const savings = Math.max(monthlyPerYear - dealAmount, 0);
  const shortDate = getDealLastDayLabel(i18n.language, "short");

  const c = isDark
    ? {
        bg: ChristmasColors.night,
        card: "rgba(255,255,255,0.06)",
        border: "rgba(255,255,255,0.12)",
        selected: ChristmasColors.gold,
        title: ChristmasColors.white,
        price: ChristmasColors.white,
        muted: ChristmasColors.onNavy,
        label: ChristmasColors.berryOnDark,
        savings: ChristmasColors.pineOnDark,
        divider: "rgba(255,255,255,0.10)",
        cta: ChristmasColors.gold,
        ctaText: ChristmasColors.night,
      }
    : {
        bg: ChristmasColors.snow,
        card: ChristmasColors.white,
        border: "#E3E7F1",
        selected: ChristmasColors.navy,
        title: "#1E2235",
        price: ChristmasColors.navy,
        muted: ChristmasColors.onSnow,
        label: ChristmasColors.berry,
        savings: ChristmasColors.pine,
        divider: "#EEF0F5",
        cta: ChristmasColors.navy,
        ctaText: ChristmasColors.white,
      };

  return (
    <View style={[styles.screen, { backgroundColor: c.bg }]}>
      <StatusBar
        barStyle="light-content"
        backgroundColor="transparent"
        translucent
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* ── Header band ── */}
        <View
          style={[styles.band, { paddingTop: insets.top + RFPercentage(1.5) }]}
        >
          <View
            pointerEvents="none"
            style={[styles.snow, { width, height: screenHeight }]}
          >
            <SnowfallOverlay background="dark" />
          </View>

          <TouchableOpacity
            onPress={onBack}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={styles.backButton}
          >
            <Ionicons
              name="chevron-back"
              size={RFPercentage(2.6)}
              color={ChristmasColors.white}
            />
          </TouchableOpacity>

          <View style={styles.pill}>
            <Text style={styles.pillText}>
              {t("upgradePlan.xmas.pill", { date: shortDate }).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.bandTitle}>{t("upgradePlan.xmas.title")}</Text>
          <Text style={styles.bandSub}>
            {t("upgradePlan.xmas.subtitle", {
              deal: money(dealAmount),
              regular: money(deal.yearlyAmount),
            })}
          </Text>
        </View>

        <View style={styles.content}>
          {/* ── Current plan vs Christmas Yearly ── */}
          <View style={styles.planRow}>
            <View
              style={[
                styles.planCard,
                { backgroundColor: c.card, borderColor: c.border },
              ]}
            >
              <Text style={[styles.planLabel, { color: c.muted }]}>
                {t("upgradePlan.currentPlan")}
              </Text>
              <Text style={[styles.planName, { color: c.title }]}>
                {t("subscriptionV2.monthly")}
              </Text>
              <Text style={[styles.planPrice, { color: c.title }]}>
                {monthlyPrice}
                {t("upgradePlan.xmas.perMonthShort")}
              </Text>
            </View>

            <View
              style={[
                styles.planCard,
                {
                  backgroundColor: c.card,
                  borderColor: c.selected,
                  borderWidth: 1.5,
                },
              ]}
            >
              <Text style={[styles.planLabel, { color: c.label }]}>
                {t("founderIntro.xmas.yearlyDealTitle").toUpperCase()}
              </Text>
              <Text style={[styles.struck, { color: c.muted }]}>
                {formatPrice(deal.yearlyAmount, currency)}
              </Text>
              <Text style={[styles.planPrice, { color: c.price }]}>
                {`${deal.dealPrice} ${t("founderIntro.xmas.firstYear")}`}
              </Text>
            </View>
          </View>

          {/* ── Plan comparison ── */}
          <View
            style={[
              styles.compareCard,
              { backgroundColor: c.card, borderColor: c.border },
            ]}
          >
            <Text style={[styles.compareTitle, { color: c.title }]}>
              {t("upgradePlan.planComparison")}
            </Text>
            <View style={styles.compareRow}>
              <Text style={[styles.compareLabel, { color: c.muted }]}>
                {t("upgradePlan.xmas.monthlyPerYear")}
              </Text>
              <Text style={[styles.compareValue, { color: c.title }]}>
                {money(monthlyPerYear)}
              </Text>
            </View>
            <View style={styles.compareRow}>
              <Text style={[styles.compareLabel, { color: c.muted }]}>
                {t("upgradePlan.xmas.dealFirstYear")}
              </Text>
              <Text style={[styles.compareValue, { color: c.title }]}>
                {money(dealAmount)}
              </Text>
            </View>
            <View style={[styles.divider, { backgroundColor: c.divider }]} />
            <View style={styles.compareRow}>
              <Text style={[styles.savingsLabel, { color: c.title }]}>
                {t("upgradePlan.xmas.savingsYear1")}
              </Text>
              <Text style={[styles.savingsValue, { color: c.savings }]}>
                {money(Math.round(savings * 100) / 100)}
              </Text>
            </View>
            <Text style={[styles.compareNote, { color: c.muted }]}>
              {t("upgradePlan.xmas.note", {
                regular: money(deal.yearlyAmount),
                monthly: money(monthlyPerYear / 12),
              })}
            </Text>
          </View>

          {/* ── Benefits ── */}
          <View style={styles.benefits}>
            {["upgradePlan.xmas.benefit1", "upgradePlan.xmas.benefit2"].map(
              (key) => (
                <Text key={key} style={[styles.benefit, { color: c.muted }]}>
                  {`✓  ${t(key)}`}
                </Text>
              ),
            )}
          </View>
        </View>
      </ScrollView>

      {/* ── CTA pinned to the bottom ── */}
      <View
        style={[
          styles.footer,
          {
            backgroundColor: c.bg,
            paddingBottom: Math.max(insets.bottom, RFPercentage(2)),
          },
        ]}
      >
        <TouchableOpacity
          onPress={onUpgrade}
          disabled={loading}
          activeOpacity={0.88}
          accessibilityRole="button"
          style={[styles.cta, { backgroundColor: c.cta }]}
        >
          {loading ? (
            <ActivityIndicator size="small" color={c.ctaText} />
          ) : (
            <Text style={[styles.ctaText, { color: c.ctaText }]}>
              {t("upgradePlan.upgradeNow")}
            </Text>
          )}
        </TouchableOpacity>
        <Text style={[styles.footNote, { color: c.muted }]}>
          {t("upgradePlan.xmas.footer", { date: shortDate })}
        </Text>
      </View>
    </View>
  );
};

export default ChristmasUpgradePlan;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { paddingBottom: RFPercentage(3) },
  band: {
    backgroundColor: ChristmasColors.navy,
    borderBottomLeftRadius: RFPercentage(3.5),
    borderBottomRightRadius: RFPercentage(3.5),
    paddingHorizontal: RFPercentage(3),
    paddingBottom: RFPercentage(3.5),
    overflow: "hidden",
  },
  snow: { position: "absolute", top: 0, left: 0 },
  backButton: {
    width: RFPercentage(5.4),
    height: RFPercentage(5.4),
    borderRadius: RFPercentage(1.6),
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  pill: {
    alignSelf: "flex-start",
    marginTop: RFPercentage(2.4),
    backgroundColor: ChristmasColors.berry,
    borderRadius: 999,
    paddingHorizontal: RFPercentage(1.4),
    paddingVertical: RFPercentage(0.5),
  },
  pillText: {
    color: ChristmasColors.white,
    fontSize: RFPercentage(1.4),
    fontFamily: "Poppins_600SemiBold",
    letterSpacing: 1,
  },
  bandTitle: {
    marginTop: RFPercentage(1.4),
    color: ChristmasColors.white,
    fontSize: RFPercentage(2.5),
    fontFamily: "Poppins_700Bold",
  },
  bandSub: {
    marginTop: RFPercentage(0.6),
    color: ChristmasColors.onNavy,
    fontSize: RFPercentage(1.8),
    fontFamily: "Poppins_400Regular",
  },
  content: {
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: "center",
    paddingHorizontal: RFPercentage(3),
  },
  planRow: {
    flexDirection: "row",
    gap: RFPercentage(1.6),
    marginTop: RFPercentage(2.6),
  },
  planCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: RFPercentage(2.2),
    padding: RFPercentage(2),
  },
  planLabel: {
    fontSize: RFPercentage(1.35),
    fontFamily: "Poppins_600SemiBold",
    letterSpacing: 1,
  },
  planName: {
    marginTop: RFPercentage(1.2),
    fontSize: RFPercentage(1.9),
    fontFamily: "Poppins_600SemiBold",
  },
  struck: {
    marginTop: RFPercentage(1),
    fontSize: RFPercentage(1.6),
    fontFamily: "Poppins_400Regular",
    textDecorationLine: "line-through",
  },
  planPrice: {
    marginTop: RFPercentage(0.2),
    fontSize: RFPercentage(2),
    fontFamily: "Poppins_700Bold",
  },
  compareCard: {
    marginTop: RFPercentage(2),
    borderWidth: 1,
    borderRadius: RFPercentage(2.2),
    padding: RFPercentage(2.2),
  },
  compareTitle: {
    fontSize: RFPercentage(2),
    fontFamily: "Poppins_600SemiBold",
    marginBottom: RFPercentage(1),
  },
  compareRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: RFPercentage(0.9),
  },
  compareLabel: {
    flex: 1,
    marginRight: RFPercentage(1),
    fontSize: RFPercentage(1.75),
    fontFamily: "Poppins_400Regular",
  },
  compareValue: {
    fontSize: RFPercentage(1.8),
    fontFamily: "Poppins_600SemiBold",
  },
  divider: { height: 1, marginVertical: RFPercentage(0.8) },
  savingsLabel: {
    flex: 1,
    marginRight: RFPercentage(1),
    fontSize: RFPercentage(1.95),
    fontFamily: "Poppins_600SemiBold",
  },
  savingsValue: {
    fontSize: RFPercentage(2),
    fontFamily: "Poppins_700Bold",
  },
  compareNote: {
    marginTop: RFPercentage(0.8),
    fontSize: RFPercentage(1.5),
    lineHeight: RFPercentage(2.3),
    fontFamily: "Poppins_400Regular",
  },
  benefits: { marginTop: RFPercentage(2.6), gap: RFPercentage(1) },
  benefit: {
    fontSize: RFPercentage(1.8),
    fontFamily: "Poppins_400Regular",
  },
  footer: {
    paddingHorizontal: RFPercentage(3),
    paddingTop: RFPercentage(1.5),
  },
  cta: {
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: "center",
    height: RFPercentage(7),
    borderRadius: RFPercentage(2),
    alignItems: "center",
    justifyContent: "center",
  },
  ctaText: {
    fontSize: RFPercentage(1.9),
    fontFamily: "Poppins_600SemiBold",
    lineHeight: RFPercentage(2.4),
  },
  footNote: {
    marginTop: RFPercentage(1.4),
    fontSize: RFPercentage(1.5),
    fontFamily: "Poppins_400Regular",
    textAlign: "center",
  },
});

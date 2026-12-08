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
import Feather from "@expo/vector-icons/Feather";
import Ionicons from "@expo/vector-icons/Ionicons";
import LottieView from "lottie-react-native";
import { useTranslation } from "react-i18next";
import { ChristmasColors } from "../../config/christmas";
import {
  getIntroMonthlyAmount,
  getPlanAmount,
  getRegularYearlyEquivalent,
  getYearlySavings,
  INTRO_MONTHS,
} from "../../config/subscriptionPricing";
import {
  formatPrice,
  getDealLastDayLabel,
  getUserCurrency,
  getYearlyDealView,
} from "./christmasPricing";
import SnowfallOverlay from "./SnowfallOverlay";

const TREE = require("../../../assets/lottie/christmas-tree-2.json");
const CONTENT_MAX_WIDTH = 560;

export type ChristmasPlanId = "monthly" | "yearly";

type Props = {
  selectedPlan: string;
  onSelectPlan: (plan: ChristmasPlanId) => void;
  onContinue: () => void;
  loading: boolean;
  isDark: boolean;
  onBack: () => void;
  onMaybeLater: () => void;
  /** Active founder: Christmas Yearly converts their Founder plan. */
  founderActive?: boolean;
};

const BENEFIT_KEYS = [
  "subscriptionV2.xmas.benefit1",
  "subscriptionV2.xmas.benefit2",
  "subscriptionV2.xmas.benefit3",
  "subscriptionV2.xmas.benefit4",
];

/**
 * Christmas layout for SubscriptionV2. Presentational: plan selection state
 * and the Stripe payment sheet stay in the screen. The yearly card shows the
 * Christmas deal ($59 first year) while isChristmasYearlyDealActive(), and the
 * regular yearly price after the deal ends (20 Jan).
 */
const ChristmasSubscription: React.FC<Props> = ({
  selectedPlan,
  onSelectPlan,
  onContinue,
  loading,
  isDark,
  onBack,
  onMaybeLater,
  founderActive = false,
}) => {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width, height: screenHeight } = useWindowDimensions();

  // ── Pricing (config/subscriptionPricing.ts is the source of truth) ──
  const currency = getUserCurrency();
  const deal = getYearlyDealView(currency);
  const monthlyAmount = getPlanAmount("monthly", currency);

  const yearly = deal.dealOn
    ? {
        title: t("founderIntro.xmas.yearlyDealTitle"),
        struck: formatPrice(deal.yearlyAmount, currency),
        price: deal.dealPrice,
        suffix: t("founderIntro.xmas.firstYear"),
        note: t("home.xmas.dealSub", {
          price: formatPrice(deal.yearlyAmount, currency),
          date: getDealLastDayLabel(i18n.language),
        }),
      }
    : {
        title: t("subscriptionV2.yearly"),
        struck: formatPrice(getRegularYearlyEquivalent(currency), currency),
        price: deal.yearlyPrice,
        suffix: t("founderIntro.xmas.perYear"),
        note: t("subscriptionV2.yearlySavingsCaption", {
          amount: formatPrice(getYearlySavings(currency).amount, currency),
        }),
      };

  const plans = [
    {
      id: "yearly" as const,
      ...yearly,
      save: deal.savePercent,
    },
    {
      id: "monthly" as const,
      title: t("subscriptionV2.monthly"),
      struck: null,
      price: formatPrice(getIntroMonthlyAmount(currency), currency),
      suffix: t("founderIntro.xmas.perMonthIntro", { months: INTRO_MONTHS }),
      note: t("subscriptionV2.thenAfter", {
        price: formatPrice(monthlyAmount, currency),
      }),
      save: 0,
    },
  ];
  const selectedTitle = plans.find((p) => p.id === selectedPlan)?.title ?? "";

  const c = isDark
    ? {
        bg: ChristmasColors.night,
        card: "rgba(255,255,255,0.06)",
        cardBorder: "rgba(255,255,255,0.12)",
        cardSelected: ChristmasColors.gold,
        title: ChristmasColors.white,
        price: ChristmasColors.white,
        muted: ChristmasColors.onNavy,
        cta: ChristmasColors.gold,
        ctaText: ChristmasColors.night,
      }
    : {
        bg: ChristmasColors.snow,
        card: ChristmasColors.white,
        cardBorder: "#E3E7F1",
        cardSelected: ChristmasColors.navy,
        title: "#1E2235",
        price: ChristmasColors.navy,
        muted: ChristmasColors.onSnow,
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
        contentContainerStyle={{
          paddingBottom: Math.max(insets.bottom, RFPercentage(2)),
        }}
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

          <View style={styles.bandRow}>
            <View style={styles.bandText}>
              <Text style={styles.tag}>{t("onBoarding.xmas.tag")}</Text>
              <Text style={styles.bandTitle}>
                {t("subscriptionV2.xmas.title")}
              </Text>
              <Text style={styles.bandSub}>
                {deal.dealOn
                  ? t("subscriptionV2.xmas.dealEnds", {
                      date: getDealLastDayLabel(i18n.language, "long"),
                    })
                  : t("subscriptionV2.startFree")}
              </Text>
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
        </View>

        <View style={styles.content}>
          {/* ── Plans ── */}
          {plans.map((plan) => {
            const selected = selectedPlan === plan.id;
            return (
              <TouchableOpacity
                key={plan.id}
                onPress={() => onSelectPlan(plan.id)}
                activeOpacity={0.85}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                style={[
                  styles.card,
                  {
                    backgroundColor: c.card,
                    borderColor: selected ? c.cardSelected : c.cardBorder,
                    borderWidth: selected ? 1.2 : 1,
                  },
                ]}
              >
                <View style={styles.cardHeader}>
                  <Text style={[styles.cardTitle, { color: c.title }]}>
                    {plan.title}
                  </Text>
                  {plan.save > 0 && (
                    <View
                      style={[
                        styles.savePill,
                        isDark && {
                          backgroundColor: ChristmasColors.pineTintDark,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.savePillText,
                          isDark && { color: ChristmasColors.pineOnDark },
                        ]}
                      >
                        {t("subscriptionV2.saveLabel", { percent: plan.save })}
                      </Text>
                    </View>
                  )}
                </View>
                <View style={styles.priceRow}>
                  {!!plan.struck && (
                    <Text style={[styles.struck, { color: c.muted }]}>
                      {plan.struck}
                    </Text>
                  )}
                  <Text style={[styles.price, { color: c.price }]}>
                    {plan.price}
                  </Text>
                  <Text style={[styles.suffix, { color: c.muted }]}>
                    {plan.suffix}
                  </Text>
                </View>
                <Text style={[styles.cardNote, { color: c.muted }]}>
                  {plan.note}
                </Text>
              </TouchableOpacity>
            );
          })}

          {/* ── Benefits ── */}
          <View style={styles.benefits}>
            {BENEFIT_KEYS.map((key) => (
              <View key={key} style={styles.benefitRow}>
                <Feather
                  name="gift"
                  size={RFPercentage(2.2)}
                  color={
                    isDark ? ChristmasColors.berryOnDark : ChristmasColors.berry
                  }
                />
                <Text style={[styles.benefitText, { color: c.muted }]}>
                  {t(key)}
                </Text>
              </View>
            ))}
          </View>

          {/* ── Founder → Christmas Yearly conversion note ── */}
          {founderActive && deal.dealOn && selectedPlan === "yearly" && (
            <View
              style={[
                styles.founderNote,
                {
                  backgroundColor: isDark
                    ? ChristmasColors.goldTintDark
                    : ChristmasColors.goldTint,
                },
              ]}
            >
              <Ionicons
                name="ribbon-outline"
                size={RFPercentage(2.4)}
                color={
                  isDark ? ChristmasColors.gold : ChristmasColors.goldOnSnow
                }
              />
              <Text
                style={[
                  styles.founderNoteText,
                  {
                    color: isDark
                      ? ChristmasColors.white
                      : ChristmasColors.goldOnSnow,
                  },
                ]}
              >
                {t("subscriptionV2.xmas.founderConvert", {
                  price: deal.dealPrice,
                })}
              </Text>
            </View>
          )}

          {/* ── CTA ── */}
          <TouchableOpacity
            onPress={onContinue}
            disabled={loading}
            activeOpacity={0.88}
            accessibilityRole="button"
            style={[styles.cta, { backgroundColor: c.cta }]}
          >
            {loading ? (
              <ActivityIndicator size="small" color={c.ctaText} />
            ) : (
              <Text style={[styles.ctaText, { color: c.ctaText }]}>
                {`${t("subscriptionV2.continueWith")} ${selectedTitle}`}
              </Text>
            )}
          </TouchableOpacity>

          <Text style={[styles.footNote, { color: c.muted }]}>
            {deal.dealOn
              ? t("subscriptionV2.xmas.noteDeal")
              : t("subscriptionV2.xmas.note")}
          </Text>

          <TouchableOpacity
            onPress={onMaybeLater}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 20, right: 20 }}
            style={styles.maybeLater}
          >
            <Text style={[styles.maybeLaterText, { color: c.title }]}>
              {t("subscriptionV2.maybeLater")}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const TREE_SIZE = RFPercentage(17);

const styles = StyleSheet.create({
  screen: { flex: 1 },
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
  bandRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginTop: RFPercentage(2),
  },
  bandText: { flex: 1, paddingRight: RFPercentage(1) },
  tag: {
    color: ChristmasColors.gold,
    fontSize: RFPercentage(1.55),
    fontFamily: "Poppins_600SemiBold",
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  bandTitle: {
    marginTop: RFPercentage(1),
    color: ChristmasColors.white,
    fontSize: RFPercentage(2.5),
    fontFamily: "Poppins_700Bold",
  },
  bandSub: {
    marginTop: RFPercentage(0.4),
    color: ChristmasColors.onNavy,
    fontSize: RFPercentage(1.7),
    fontFamily: "Poppins_400Regular",
  },
  treeWrap: {
    width: TREE_SIZE * 0.6,
    height: TREE_SIZE * 0.8,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  tree: {
    width: TREE_SIZE,
    height: TREE_SIZE,
    marginBottom: -TREE_SIZE * 0.08,
  },
  content: {
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: "center",
    paddingHorizontal: RFPercentage(3),
    paddingTop: RFPercentage(1),
  },
  card: {
    marginTop: RFPercentage(2),
    borderRadius: RFPercentage(2),
    padding: RFPercentage(2.4),
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTitle: {
    fontSize: RFPercentage(2),
    fontFamily: "Poppins_600SemiBold",
  },
  savePill: {
    backgroundColor: ChristmasColors.pineTint,
    borderRadius: 999,
    paddingHorizontal: RFPercentage(1.3),
    paddingVertical: RFPercentage(0.35),
  },
  savePillText: {
    color: ChristmasColors.pine,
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
    fontSize: RFPercentage(1.9),
    fontFamily: "Poppins_400Regular",
    textDecorationLine: "line-through",
    marginRight: RFPercentage(1),
    opacity: 0.8,
  },
  price: {
    fontSize: RFPercentage(3),
    fontFamily: "Poppins_700Bold",
    marginRight: RFPercentage(0.8),
  },
  suffix: {
    fontSize: RFPercentage(1.8),
    fontFamily: "Poppins_400Regular",
  },
  cardNote: {
    marginTop: RFPercentage(0.8),
    fontSize: RFPercentage(1.45),
    fontFamily: "Poppins_400Regular",
  },
  benefits: {
    marginTop: RFPercentage(3),
    gap: RFPercentage(1.6),
  },
  benefitRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: RFPercentage(1.4),
  },
  benefitText: {
    flex: 1,
    fontSize: RFPercentage(1.8),
    fontFamily: "Poppins_400Regular",
  },
  founderNote: {
    marginTop: RFPercentage(3),
    flexDirection: "row",
    alignItems: "flex-start",
    gap: RFPercentage(1.2),
    borderRadius: RFPercentage(1.8),
    padding: RFPercentage(1.8),
  },
  founderNoteText: {
    flex: 1,
    fontSize: RFPercentage(1.6),
    lineHeight: RFPercentage(2.4),
    fontFamily: "Poppins_500Medium",
  },
  cta: {
    marginTop: RFPercentage(4),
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
    marginTop: RFPercentage(1.6),
    fontSize: RFPercentage(1.55),
    fontFamily: "Poppins_400Regular",
    textAlign: "center",
    lineHeight: RFPercentage(2.4),
  },
  maybeLater: {
    alignSelf: "center",
    marginTop: RFPercentage(2),
    paddingVertical: RFPercentage(0.5),
  },
  maybeLaterText: {
    fontSize: RFPercentage(1.8),
    fontFamily: "Poppins_500Medium",
  },
});

export default ChristmasSubscription;

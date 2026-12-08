import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { RFPercentage } from "react-native-responsive-fontsize";
import { useTranslation } from "react-i18next";
import { CHRISTMAS_YEARLY_DEAL, ChristmasColors } from "../../config/christmas";
import { getPlanAmount } from "../../config/subscriptionPricing";
import { formatPrice, getUserCurrency } from "./christmasPricing";
import type { PlanCurrency } from "../../config/subscriptionPricing";

type Props = {
  /** Formatted renewal / expiry date (Stripe currentPeriodEnd), if synced. */
  renewalDate: string | null;
  isCancelled: boolean;
  isDark: boolean;
  loading: boolean;
  onCancel: () => void;
  /** What Stripe last billed (userData.subscription.amountPaid), if synced. */
  amountPaid?: number | null;
  /** Billing currency of that payment (userData.subscription.currency). */
  amountCurrency?: string | null;
};

/**
 * My Subscription for a Christmas Yearly subscriber (first year at the deal
 * price). Per design the cancel flow stays undecorated: no snow, no offers.
 * The screen keeps its own cancelled banner, confirmation modal and API call.
 */
const ChristmasYearlySubscription: React.FC<Props> = ({
  renewalDate,
  isCancelled,
  isDark,
  loading,
  onCancel,
  amountPaid,
  amountCurrency,
}) => {
  const { t } = useTranslation();
  // Show prices in the currency the user is actually billed in (Stripe sends
  // it lowercase, e.g. "eur"); fall back to the device-locale currency.
  const billed = amountCurrency?.toUpperCase();
  const currency: PlanCurrency =
    billed === "USD" || billed === "EUR" || billed === "CHF"
      ? billed
      : getUserCurrency();
  const deal = formatPrice(
    CHRISTMAS_YEARLY_DEAL.firstYearPrice[currency] ??
      CHRISTMAS_YEARLY_DEAL.firstYearPrice.USD,
    currency,
  );
  const regular = formatPrice(getPlanAmount("yearly", currency), currency);
  // amountPaid is the last invoice: 59 in year 1, 79 after a renewal.
  const isRenewedAtRegular =
    typeof amountPaid === "number" &&
    amountPaid >= getPlanAmount("yearly", currency) - 0.005;

  const c = isDark
    ? {
        card: "rgba(255,255,255,0.06)",
        border: "rgba(255,255,255,0.12)",
        title: ChristmasColors.white,
        muted: ChristmasColors.onNavy,
        danger: ChristmasColors.berryOnDark,
      }
    : {
        card: ChristmasColors.white,
        border: "#E3E7F1",
        title: "#1E2235",
        muted: ChristmasColors.onSnow,
        danger: "#E5484D",
      };

  const heroLine = isCancelled
    ? renewalDate
      ? t("cancelSubscription.expiresOn", { date: renewalDate })
      : t("cancelSubscription.cancelledBannerTitle")
    : renewalDate
      ? t("cancelSubscription.xmas.renewsAt", {
          date: renewalDate,
          price: regular,
        })
      : t("cancelSubscription.xmas.renewsAtNoDate", { price: regular });

  const rows = [
    {
      label: t("cancelSubscription.currentPriceLabel"),
      // From the first renewal on, Stripe bills the regular yearly price.
      value: isRenewedAtRegular
        ? t("cancelSubscription.xmas.perYearValue", { price: regular })
        : t("cancelSubscription.xmas.firstYearValue", { price: deal }),
    },
    {
      label: t("cancelSubscription.xmas.fromYear2"),
      value: t("cancelSubscription.xmas.perYearValue", { price: regular }),
    },
    ...(renewalDate
      ? [
          {
            label: isCancelled
              ? t("cancelSubscription.xmas.accessUntil")
              : t("cancelSubscription.xmas.nextRenewal"),
            value: renewalDate,
          },
        ]
      : []),
  ];

  return (
    <View style={styles.wrap}>
      {/* ── Plan hero ── */}
      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <Text style={styles.heroLabel}>
            {t("cancelSubscription.yearlyPlan")}
          </Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {t("founderIntro.xmas.yearlyDealTitle")}
            </Text>
          </View>
        </View>
        <View style={styles.heroPriceRow}>
          <Text style={styles.heroPrice}>
            {isRenewedAtRegular ? regular : deal}
          </Text>
          <Text style={styles.heroSuffix}>
            {isRenewedAtRegular
              ? t("founderIntro.xmas.perYear")
              : t("founderIntro.xmas.firstYear")}
          </Text>
        </View>
        <Text style={styles.heroLine}>{heroLine}</Text>
      </View>

      {/* ── Price details ── */}
      <View
        style={[
          styles.card,
          { backgroundColor: c.card, borderColor: c.border },
        ]}
      >
        {rows.map((row) => (
          <View key={row.label} style={styles.row}>
            <Text style={[styles.rowLabel, { color: c.muted }]}>
              {row.label}
            </Text>
            <Text style={[styles.rowValue, { color: c.title }]}>
              {row.value}
            </Text>
          </View>
        ))}
      </View>

      {/* ── Cancellation details (before cancelling only) ── */}
      {!isCancelled && (
        <View
          style={[
            styles.card,
            { backgroundColor: c.card, borderColor: c.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: c.title }]}>
            {t("cancelSubscription.cancellationNote")}
          </Text>
          <Text style={[styles.cardText, { color: c.muted }]}>
            {t("cancelSubscription.yearlyCancellation")}
          </Text>
        </View>
      )}

      {!isCancelled && (
        <TouchableOpacity
          onPress={onCancel}
          disabled={loading}
          activeOpacity={0.8}
          accessibilityRole="button"
          style={[styles.cancelButton, { borderColor: c.danger }]}
        >
          <Text style={[styles.cancelText, { color: c.danger }]}>
            {t("cancelSubscription.xmas.cancelCta")}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

export default ChristmasYearlySubscription;

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    paddingHorizontal: RFPercentage(2.5),
    paddingTop: RFPercentage(2),
  },
  hero: {
    backgroundColor: ChristmasColors.navy,
    borderRadius: RFPercentage(2.6),
    padding: RFPercentage(2.4),
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heroLabel: {
    color: ChristmasColors.onNavy,
    fontSize: RFPercentage(1.5),
    fontFamily: "Poppins_600SemiBold",
    letterSpacing: 1.2,
  },
  badge: {
    backgroundColor: ChristmasColors.berry,
    borderRadius: 999,
    paddingHorizontal: RFPercentage(1.3),
    paddingVertical: RFPercentage(0.4),
  },
  badgeText: {
    color: ChristmasColors.white,
    fontSize: RFPercentage(1.4),
    fontFamily: "Poppins_600SemiBold",
  },
  heroPriceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    marginTop: RFPercentage(1.6),
  },
  heroPrice: {
    color: ChristmasColors.white,
    fontSize: RFPercentage(4.2),
    fontFamily: "Poppins_700Bold",
    marginRight: RFPercentage(1),
  },
  heroSuffix: {
    color: ChristmasColors.onNavy,
    fontSize: RFPercentage(1.9),
    fontFamily: "Poppins_400Regular",
  },
  heroLine: {
    marginTop: RFPercentage(0.6),
    color: ChristmasColors.white,
    fontSize: RFPercentage(1.85),
    fontFamily: "Poppins_400Regular",
  },
  card: {
    marginTop: RFPercentage(2),
    borderWidth: 1,
    borderRadius: RFPercentage(2.2),
    padding: RFPercentage(2.2),
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: RFPercentage(0.7),
  },
  rowLabel: {
    flex: 1,
    marginRight: RFPercentage(1),
    fontSize: RFPercentage(1.85),
    fontFamily: "Poppins_400Regular",
  },
  rowValue: {
    fontSize: RFPercentage(1.85),
    fontFamily: "Poppins_600SemiBold",
  },
  cardTitle: {
    fontSize: RFPercentage(1.95),
    fontFamily: "Poppins_600SemiBold",
  },
  cardText: {
    marginTop: RFPercentage(0.8),
    fontSize: RFPercentage(1.7),
    lineHeight: RFPercentage(2.5),
    fontFamily: "Poppins_400Regular",
  },
  cancelButton: {
    marginTop: RFPercentage(4),
    height: RFPercentage(7),
    borderRadius: RFPercentage(2),
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelText: {
    fontSize: RFPercentage(2),
    fontFamily: "Poppins_600SemiBold",
  },
});

import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  StatusBar,
  Platform,
  ScrollView,
} from "react-native";
import { RFPercentage } from "react-native-responsive-fontsize";
import { getAuth } from "firebase/auth";
import { useUser } from "../contexts/user.context";
import MyAppButton from "../components/common/MyAppButton";
import { getFirestore, doc, updateDoc } from "firebase/firestore";
import Colors from "../config/Colors";
import { Icons } from "../config/theme";
import Toast from "react-native-toast-message";
import { useTranslation } from "react-i18next";
import { useAppTheme } from "../contexts/themeContext";
import ConfirmationModal from "../components/common/ConfirmationModal";
import { getCurrencyFromLocale, formatCurrency } from "../utils/getCurrency";
import * as Localization from "expo-localization";
import CustomNav from "../components/common/CustomNav";
import {
  getPlanAmount,
  getYearlySavings,
  parseSubscriptionDate,
  resolveMonthlyPricing,
} from "../config/subscriptionPricing";
import { trackEvent } from "../observability/events";
import ChristmasYearlySubscription from "../components/christmas/ChristmasYearlySubscription";
import { isChristmasYearlyPlan } from "../config/christmas";
import { PAYMENTS_API_URL } from "../config/api";
import { createLogger } from "../utils/logger";

const log = createLogger("CancelSubscription");

function CancelSubscription({ navigation }: any) {
  const { userData } = useUser();
  const { t, i18n } = useTranslation();
  const userId = getAuth()?.currentUser?.uid;
  const firestore = getFirestore();
  const [modalVisible2, setModalVisible2] = useState(false);
  const [isloading, setIsLoading] = useState(false);
  const { theme } = useAppTheme();

  const currentPlan =
    userData?.planType || userData?.subscription?.planInterval || "monthly"; // Default to monthly if not specified
  const isYearlyPlan = currentPlan === "yearly";
  const isCancelled = !!userData?.isCancelled;
  // Christmas Yearly is its own plan (planType "christmasYearly"), separate
  // from the regular yearly plan.
  const isChristmasYearly = isChristmasYearlyPlan(userData);

  const locale = Localization.locale;
  const userCurrency = getCurrencyFromLocale(locale);

  // Which subscription stage the user is actually in. resolveMonthlyPricing
  // prefers the amount Stripe billed (subscription.amountPaid, written by the
  // webhook) and falls back to subscriptionStart + INTRO_MONTHS, so a user
  // inside the promotional window is never shown the standard price just
  // because the webhook amount hasn't landed yet.
  const monthlyPricing = resolveMonthlyPricing({
    planType: currentPlan,
    subscriptionStart: userData?.subscriptionStart,
    amountPaid: userData?.subscription?.amountPaid,
    amountCurrency: userData?.subscription?.currency,
    fallbackCurrency: userCurrency,
  });

  const isOnIntroPricing = !isYearlyPlan && monthlyPricing.isIntroPricing;

  // Yearly keeps its own base price; monthly uses the resolved current amount
  // (promotional $3.90 during the first 3 cycles, standard $7.90 after).
  const displayedAmount = isYearlyPlan
    ? getPlanAmount("yearly", userCurrency)
    : monthlyPricing.currentAmount;
  const displayedCurrency = isYearlyPlan
    ? userCurrency
    : monthlyPricing.currentCurrency;

  const formattedPrice = formatCurrency(displayedAmount, displayedCurrency);

  // Standard monthly renewal price, surfaced alongside the promotional one so
  // the user knows what the plan renews at after the intro months.
  const standardMonthlyPrice = formatCurrency(
    monthlyPricing.standardAmount,
    monthlyPricing.standardCurrency,
  );

  const cancelSubscription = async () => {
    if (!userData?.subscriptionId) {
      Toast.show({
        type: "error",
        text1: t("toast.cancelSubscription.one"),
        text2: t("toast.cancelSubscription.two"),
      });
      return;
    }
    try {
      setIsLoading(true);
      const res = await fetch(
        `${PAYMENTS_API_URL}/api/cancel-subscription`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            subscriptionId: userData?.subscriptionId,
            planType: currentPlan,
          }),
        },
      );
      const text = await res.text();
      let result: any = null;
      try {
        result = JSON.parse(text);
      } catch {
        result = null; // non-JSON response (crash page, proxy error)
      }
      if (!result?.success) {
        log.warn("cancel failed", {
          status: res.status,
          plan: currentPlan,
          message: result?.message || text?.slice(0, 200),
        });
        Toast.show({
          type: "error",
          text1: t("toast.cancelSubscription.failedTitle"),
          text2: t("toast.cancelSubscription.failedBody"),
          visibilityTime: 5000,
        });
        return;
      }
      const { currentPeriodEnd } = result;
      if (userId) {
        const userRef = doc(firestore, "users", userId);
        try {
          await updateDoc(userRef, {
            isCancelled: true,
            // Keep the stored expiration in sync with what Stripe
            // actually returns for this cancellation, so the date shown
            // on this screen always matches the latest backend data.
            ...(currentPeriodEnd
              ? { subscriptionEnd: currentPeriodEnd }
              : {}),
          });
        } catch (error) {
          console.log("Failed to update subscription status:", error);
        }
      }
      trackEvent("subscription_cancelled", { plan: String(currentPlan) });
      Toast.show({
        type: "success",
        text1: t("toast.cancelSubscription.three"),
        text2:
          isYearlyPlan || isChristmasYearly
            ? t("cancelSubscription.yearlyCancelled")
            : t("cancelSubscription.monthlyCancelled"),
        visibilityTime: 5000,
      });
    } catch (err) {
      // Network error: the request never reached the server.
      log.warn("cancel request error", err);
      Toast.show({
        type: "error",
        text1: t("toast.cancelSubscription.failedTitle"),
        text2: t("toast.cancelSubscription.failedBody"),
        visibilityTime: 5000,
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Yearly savings percentage — derived from the centralized pricing config
  // (SUBSCRIPTION_PRICES via getYearlySavings), the same single source of
  // truth SubscriptionV2 uses, so it's always correct for the user's
  // currency and needs no hardcoded number here.
  const { percentage: savingsPercentage } = getYearlySavings(userCurrency);
  const savingsLabel = t("cancelSubscription.savingLabel", {
    percent: Math.round(savingsPercentage),
  });

  // Renewal / expiration date, from the backend-provided subscriptionEnd
  // (Stripe's currentPeriodEnd, kept in sync by the cancel flow and the
  // subscription webhook). A still-renewing subscription shows when it
  // next bills; a cancelled-but-not-yet-expired one shows when access ends.
  const subscriptionEndDate = parseSubscriptionDate(userData?.subscriptionEnd);
  const formattedSubscriptionEndDate = subscriptionEndDate
    ? subscriptionEndDate.toLocaleDateString(i18n.language, {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;

  // Cancelled subscriptions stay usable until the paid period runs out, so
  // the banner states that plainly. With no synced end date yet, fall back to
  // the generic "end of your current billing period" wording.
  const cancelledBannerMessage = formattedSubscriptionEndDate
    ? t("cancelSubscription.cancelledBannerMessage", {
        date: formattedSubscriptionEndDate,
      })
    : t("cancelSubscription.cancelledBannerMessageNoDate");

  const billingDateLabel = formattedSubscriptionEndDate
    ? isCancelled
      ? t("cancelSubscription.expiresOn", {
          date: formattedSubscriptionEndDate,
        })
      : t("cancelSubscription.renewsOn", {
          date: formattedSubscriptionEndDate,
        })
    : null;

  const planDetails = {
    monthly: {
      price: formattedPrice,
      period: t("subscriptionV2.perMonth") || "per month",
      title: t("subscriptionV2.monthly") || "Monthly Plan",
      savings: null,
    },
    yearly: {
      price: formattedPrice,
      period: t("subscriptionV2.perYear") || "per year",
      title: t("subscriptionV2.yearly") || "Yearly Plan",
      savings: savingsLabel,
    },
  };

  const currentPlanDetails = planDetails[currentPlan];

  return (
    <View style={[styles.screen, { backgroundColor: theme.white }]}>
      <StatusBar
        barStyle={theme.mode === "dark" ? "light-content" : "dark-content"}
        backgroundColor={"transparent"}
        translucent
      />
      <CustomNav showBack title={t("cancelSubscription.txt1")} />
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {userData?.planType && userData?.planType !== "free" ? (
          <>
            {/* Cancelled: state it up front — premium stays on until the
                already-paid period ends, and there is no further charge. */}
            {isCancelled && (
              <View
                style={[
                  styles.cancelledBanner,
                  {
                    backgroundColor: Colors.orange + "1A",
                    borderColor: Colors.orange + "66",
                  },
                ]}
              >
                <Text
                  style={[
                    styles.cancelledBannerTitle,
                    {
                      color:
                        theme.mode === "dark" ? Colors.white : Colors.darkGrey2,
                    },
                  ]}
                >
                  {t("cancelSubscription.cancelledBannerTitle")}
                </Text>
                <Text
                  style={[
                    styles.cancelledBannerText,
                    { color: theme.darkGrey },
                  ]}
                >
                  {cancelledBannerMessage}
                </Text>
              </View>
            )}

            {isChristmasYearly ? (
              <ChristmasYearlySubscription
                renewalDate={formattedSubscriptionEndDate}
                isCancelled={isCancelled}
                isDark={theme.mode === "dark"}
                loading={isloading}
                onCancel={() => setModalVisible2(true)}
                amountPaid={userData?.subscription?.amountPaid}
                amountCurrency={userData?.subscription?.currency}
              />
            ) : (
              <>
                {/* Current Plan Badge */}
                <View
                  style={[
                    styles.planBadgeContainer,
                    isCancelled && { marginTop: RFPercentage(2) },
                  ]}
                >
                  <View
                    style={[
                      styles.planBadge,
                      { backgroundColor: theme.primary },
                    ]}
                  >
                    <Text style={styles.planBadgeText}>
                      {isYearlyPlan
                        ? t("cancelSubscription.yearlyPlan")
                        : t("cancelSubscription.monthlyPlan")}
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.subscriptionContainer,
                    { borderColor: theme.stroke },
                  ]}
                >
                  <View style={styles.priceContainer}>
                    <Image style={styles.starIconLeft} source={Icons.stars} />
                    <Text
                      style={[
                        styles.planTitle,
                        {
                          color:
                            theme.mode === "dark"
                              ? Colors.white
                              : theme.primary,
                        },
                      ]}
                    >
                      {currentPlanDetails?.title}
                    </Text>

                    {/* Promotional stage: label the big figure as the price the
                    user is paying right now, so it reads unambiguously
                    against the standard price shown underneath. */}
                    {isOnIntroPricing && (
                      <View
                        style={[
                          styles.introBadge,
                          { backgroundColor: theme.primary + "1A" },
                        ]}
                      >
                        <Text
                          style={[
                            styles.introBadgeText,
                            {
                              color:
                                theme.mode === "dark"
                                  ? Colors.white
                                  : theme.primary,
                            },
                          ]}
                        >
                          {t("cancelSubscription.currentPriceLabel")}
                        </Text>
                      </View>
                    )}

                    <Text style={[styles.priceText, { color: theme.darkGrey }]}>
                      {currentPlanDetails?.price?.split(".")[0]}
                      <Text style={styles.priceDecimal}>
                        .{currentPlanDetails?.price?.split(".")[1]}
                      </Text>
                    </Text>
                    <Text
                      style={[styles.periodText, { color: theme.darkGrey }]}
                    >
                      {currentPlanDetails?.period}
                    </Text>

                    {/* Intro offer: spell out what the plan renews at once the
                    promotional months are over. */}
                    {isOnIntroPricing && (
                      <Text
                        style={[styles.renewalNote, { color: theme.darkGrey }]}
                        numberOfLines={2}
                      >
                        {t("cancelSubscription.afterIntroMonths", {
                          months: monthlyPricing.introMonths,
                          price: standardMonthlyPrice,
                        })}
                      </Text>
                    )}

                    {/* Renews on <date> while active, or expires on <date> once
                    cancelled — both from the backend-synced subscriptionEnd. */}
                    {billingDateLabel && (
                      <Text
                        style={[styles.renewalNote, { color: theme.darkGrey }]}
                        numberOfLines={2}
                      >
                        {billingDateLabel}
                      </Text>
                    )}
                  </View>

                  {currentPlanDetails?.savings && (
                    <View
                      style={[
                        styles.savingsBadge,
                        { backgroundColor: theme.secondary },
                      ]}
                    >
                      <Text style={styles.savingsText}>
                        {currentPlanDetails?.savings}
                      </Text>
                    </View>
                  )}

                  <View
                    style={[styles.divider, { borderColor: theme.stroke }]}
                  />

                  {/* Details */}
                  <View style={styles.detailsContainer}>
                    <Text
                      style={[styles.detailText, { color: theme.darkGrey }]}
                    >
                      ✓ {t("subscriptionV2.txt3")}
                    </Text>
                    <Text
                      style={[styles.detailText, { color: theme.darkGrey }]}
                    >
                      ✓ {t("subscriptionV2.txt4")}
                    </Text>
                    <Text
                      style={[styles.detailText, { color: theme.darkGrey }]}
                    >
                      ✓ {t("subscriptionV2.txt5")}
                    </Text>
                    <Text
                      style={[styles.detailText, { color: theme.darkGrey }]}
                    >
                      ✓ {t("subscriptionV2.txt6")}
                    </Text>
                    {isYearlyPlan && (
                      <>
                        <Text
                          style={[styles.detailText, { color: theme.darkGrey }]}
                        >
                          ✓{" "}
                          {t("subscriptionV2.prioritySupport") ||
                            "Priority support"}
                        </Text>
                        <Text
                          style={[styles.detailText, { color: theme.darkGrey }]}
                        >
                          ✓{" "}
                          {t("subscriptionV2.exclusiveContent") ||
                            "Exclusive content"}
                        </Text>
                      </>
                    )}
                  </View>

                  {/* Cancellation Info — pre-cancellation guidance only; after
                  cancelling, the banner above already says what happens. */}
                  {!isCancelled && (
                    <View
                      style={[
                        styles.cancellationInfo,
                        {
                          backgroundColor:
                            theme.mode === "dark"
                              ? Colors.darkGrey + "30"
                              : Colors.primary + "15",
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.cancellationTitle,
                          {
                            color:
                              theme.mode === "dark"
                                ? Colors.white
                                : theme.primary,
                          },
                        ]}
                      >
                        {t("cancelSubscription.cancellationNote") ||
                          "Cancellation Details"}
                      </Text>
                      <Text
                        style={[
                          styles.cancellationText,
                          { color: theme.darkGrey },
                        ]}
                      >
                        {isYearlyPlan
                          ? t("cancelSubscription.yearlyCancellation")
                          : t("cancelSubscription.monthlyCancellation")}
                      </Text>
                    </View>
                  )}

                  <View style={[styles.starContainer, styles.view]}>
                    <Image style={styles.starIconRight} source={Icons.stars} />
                  </View>
                </View>

                {/* Already cancelled and just riding out the paid period — no
                further action to take, so there's nothing to confirm. */}
                {!isCancelled && (
                  <View style={styles.buttonContainer}>
                    <MyAppButton
                      title={t("buttons.cancel")}
                      marginTop={RFPercentage(2)}
                      onPress={() => setModalVisible2(true)}
                      width={"90%"}
                      loading={isloading}
                    />
                  </View>
                )}
              </>
            )}
          </>
        ) : (
          <>
            <Image
              style={styles.vector}
              source={Icons.notActive}
              resizeMode="contain"
            />
            <Text style={[styles.notActive, { color: theme.heading }]}>
              {t("cancelSubscription.txt8")}
            </Text>
          </>
        )}
      </ScrollView>

      <ConfirmationModal
        isVisible={modalVisible2}
        onClose={() => setModalVisible2(false)}
        onConfirm={() => {
          cancelSubscription();
          setModalVisible2(false);
        }}
        title={t("cancelSubscription.txt10")}
        message={
          isYearlyPlan || isChristmasYearly
            ? t("cancelSubscription.yearlyConfirmation")
            : t("cancelSubscription.monthlyConfirmation")
        }
        theme={theme}
        t={t}
        loading={isloading}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: RFPercentage(4),
  },
  logo: {
    width: RFPercentage(6.5),
    height: RFPercentage(9.5),
    marginTop: RFPercentage(2),
    alignSelf: "center",
  },
  backButton: {
    position: "absolute",
    left: RFPercentage(0),
  },
  subscriptionImage: {
    width: RFPercentage(50),
    height: RFPercentage(22),
    marginTop: RFPercentage(6),
    alignSelf: "center",
  },
  vector: {
    marginTop: RFPercentage(10),
    width: RFPercentage(34),
    height: RFPercentage(34),
    alignSelf: "center",
  },
  premiumInfo: {
    marginTop: Platform.OS === "android" ? RFPercentage(5) : RFPercentage(3),
    width: "90%",
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
  },
  premiumText: {
    color: Colors.darkGrey,
    fontSize: RFPercentage(2),
    fontFamily: "Poppins_600SemiBold",
    textAlign: "center",
  },
  planBadgeContainer: {
    alignItems: "center",
    marginTop: RFPercentage(6),
  },
  planBadge: {
    paddingHorizontal: RFPercentage(2),
    paddingVertical: RFPercentage(0.8),
    borderRadius: RFPercentage(1),
  },
  planBadgeText: {
    color: Colors.white,
    fontSize: RFPercentage(1.4),
    fontFamily: "Poppins_600SemiBold",
  },
  subscriptionContainer: {
    justifyContent: "flex-start",
    alignItems: "center",
    width: "90%",
    borderColor: Colors.stroke,
    borderWidth: RFPercentage(0.1),
    borderRadius: RFPercentage(2),
    marginTop: RFPercentage(2),
    alignSelf: "center",
    paddingBottom: RFPercentage(2),
  },
  priceContainer: {
    width: "90%",
    justifyContent: "center",
    alignItems: "center",
    marginTop: RFPercentage(2),
  },
  planTitle: {
    fontSize: RFPercentage(2),
    fontFamily: "Poppins_700Bold",
    marginBottom: RFPercentage(1),
    textAlign: "center",
  },
  priceText: {
    color: Colors.darkGrey,
    fontSize: RFPercentage(3.5),
    fontFamily: "Poppins_700Bold",
    textAlign: "center",
  },
  priceDecimal: {
    fontSize: RFPercentage(2),
    fontFamily: "Poppins_600SemiBold",
  },
  renewalNote: {
    fontSize: RFPercentage(1.45),
    fontFamily: "Poppins_500Medium",
    marginTop: RFPercentage(0.6),
    textAlign: "center",
  },
  introBadge: {
    paddingHorizontal: RFPercentage(1.4),
    paddingVertical: RFPercentage(0.4),
    borderRadius: RFPercentage(1),
    marginBottom: RFPercentage(0.6),
  },
  introBadgeText: {
    fontSize: RFPercentage(1.3),
    fontFamily: "Poppins_600SemiBold",
    textAlign: "center",
  },
  periodText: {
    fontSize: RFPercentage(1.6),
    fontFamily: "Poppins_400Regular",
    color: Colors.darkGrey,
    marginTop: RFPercentage(0.5),
  },
  savingsBadge: {
    paddingHorizontal: RFPercentage(2),
    paddingVertical: RFPercentage(0.6),
    borderRadius: RFPercentage(1),
    marginTop: RFPercentage(1),
  },
  savingsText: {
    color: Colors.white,
    fontSize: RFPercentage(1.3),
    fontFamily: "Poppins_600SemiBold",
  },
  starIconLeft: {
    position: "absolute",
    left: RFPercentage(-1.5),
    width: RFPercentage(6),
    height: RFPercentage(6),
  },
  divider: {
    width: "100%",
    height: RFPercentage(0.1),
    borderColor: Colors.stroke,
    borderWidth: RFPercentage(0.1),
    marginTop: RFPercentage(2),
  },
  detailsContainer: {
    paddingVertical: RFPercentage(2),
    width: "90%",
    justifyContent: "flex-start",
    alignItems: "flex-start",
  },
  detailText: {
    color: Colors.darkGrey,
    fontSize: RFPercentage(1.5),
    marginTop: RFPercentage(1),
    fontFamily: "Poppins_400Regular",
    lineHeight: RFPercentage(2),
  },
  cancelledBanner: {
    width: "90%",
    alignSelf: "center",
    marginTop: RFPercentage(3),
    padding: RFPercentage(1.8),
    borderRadius: RFPercentage(1.2),
    borderWidth: RFPercentage(0.12),
  },
  cancelledBannerTitle: {
    fontSize: RFPercentage(1.7),
    fontFamily: "Poppins_600SemiBold",
    marginBottom: RFPercentage(0.6),
  },
  cancelledBannerText: {
    fontSize: RFPercentage(1.45),
    fontFamily: "Poppins_400Regular",
    lineHeight: RFPercentage(2.1),
  },
  cancellationInfo: {
    width: "90%",
    padding: RFPercentage(2),
    backgroundColor: Colors.lightGrey,
    borderRadius: RFPercentage(1),
    marginTop: RFPercentage(1),
  },
  cancellationTitle: {
    fontSize: RFPercentage(1.6),
    fontFamily: "Poppins_600SemiBold",
    marginBottom: RFPercentage(0.5),
  },
  cancellationText: {
    fontSize: RFPercentage(1.4),
    fontFamily: "Poppins_400Regular",
    lineHeight: RFPercentage(2),
  },
  starContainer: {
    width: "90%",
    justifyContent: "center",
    alignItems: "center",
    marginTop: RFPercentage(1),
  },
  starIconRight: {
    position: "absolute",
    right: RFPercentage(-1.5),
    width: RFPercentage(6),
    height: RFPercentage(6),
    bottom: -3,
  },
  notActive: {
    color: Colors.darkGrey,
    fontSize: RFPercentage(2),
    fontFamily: "Poppins_500Medium",
    marginTop: RFPercentage(2),
    paddingHorizontal: RFPercentage(8),
    textAlign: "center",
  },
  buttonContainer: {
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    marginTop: RFPercentage(6),
  },
  view: { bottom: RFPercentage(1) },
});

export default CancelSubscription;

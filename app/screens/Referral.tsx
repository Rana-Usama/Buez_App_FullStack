import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { RFPercentage } from "react-native-responsive-fontsize";
import { useTranslation } from "react-i18next";
import Toast from "react-native-toast-message";
import { useRoute } from "@react-navigation/native";
import CustomNav from "../components/common/CustomNav";
import MyAppButton from "../components/common/MyAppButton";
import Colors from "../config/Colors";
import { useAppTheme } from "../contexts/themeContext";
import { FIREBASE_AUTH } from "../../firebaseConfig";
import { useReferralSummary } from "../hooks/useReferralSummary";
import {
  redeemReferralReward,
  ReferralError,
  referralErrorKey,
} from "../services/Referral.service";
import { trackEvent } from "../observability/events";
import ReferralCodePrompt from "../components/referral/ReferralCodePrompt";
import BoostPostPicker from "../components/referral/BoostPostPicker";
import AmbassadorBadge, { primeAmbassadorCache } from "../components/referral/AmbassadorBadge";
import { ReferralReward } from "../types/referral.types";

function Referral() {
  const { t } = useTranslation();
  const { theme } = useAppTheme();
  const isDark = theme.mode === "dark";
  const { summary, setSummary, loading, refreshing, error, refresh } = useReferralSummary();

  const [redeemingId, setRedeemingId] = useState<string | null>(null);
  const [codePromptVisible, setCodePromptVisible] = useState(false);
  const [boostPickerVisible, setBoostPickerVisible] = useState(false);

  // Arriving from the "free Post Boost" toast → open the picker once loaded.
  const route = useRoute<any>();
  const openBoostOnLoad = useRef(route.params?.openBoost === true);
  useEffect(() => {
    if (openBoostOnLoad.current && summary && summary.boostCredits > 0) {
      openBoostOnLoad.current = false;
      setBoostPickerVisible(true);
    }
  }, [summary]);

  const accent = isDark ? theme.primary2 : Colors.primary;
  // Disabled pill buttons: solid muted fill + muted label instead of fading
  // the whole button (white text at 40% opacity was unreadable).
  const disabledBtnBg = isDark ? "#1E293B" : Colors.primaryAlpha10;
  const disabledBtnText = theme.darkGrey2;
  const cardStyle = {
    backgroundColor: isDark ? theme.cartsBackground : Colors.white,
    borderColor: theme.border,
  };

  useEffect(() => {
    const uid = FIREBASE_AUTH.currentUser?.uid;
    if (uid && summary) primeAmbassadorCache(uid, summary.ambassador);
  }, [summary]);

  const handleShare = async () => {
    if (!summary?.code) return;
    try {
      const message = t("referral.share.message", {
        code: summary.code,
        url: summary.inviteUrl,
      });
      const result = await Share.share(
        { message, url: summary.inviteUrl ?? undefined },
        { dialogTitle: t("referral.share.title"), subject: t("referral.share.title") },
      );
      if (result.action === Share.sharedAction) trackEvent("referral_link_shared");
    } catch {
      // User closed the sheet or sharing is unavailable — nothing to do.
    }
  };

  const handleRedeem = async (reward: ReferralReward) => {
    if (!summary || redeemingId) return;
    setRedeemingId(reward.id);
    try {
      const result = await redeemReferralReward(reward.id);
      setSummary({ ...summary, points: result.points, boostCredits: result.boostCredits });
      Toast.show({
        type: "success",
        text1: t("referral.redeem.successTitle"),
        text2: t("referral.redeem.successBody"),
      });
      refresh();
    } catch (e) {
      Toast.show({
        type: "error",
        text1: t("referral.redeem.failedTitle"),
        text2: t(referralErrorKey(e instanceof ReferralError ? e.code : "unknown")),
      });
    } finally {
      setRedeemingId(null);
    }
  };

  const renderHeader = () => (
    <View style={[styles.hero, { backgroundColor: isDark ? Colors.rewardNight : Colors.primary }]}>
      <View style={styles.heroIcon}>
        <Ionicons name="gift" size={RFPercentage(3.4)} color={Colors.primary} />
      </View>
      <Text style={styles.heroTitle}>{t("referral.hero.title")}</Text>
      <Text style={styles.heroBody}>
        {t("referral.hero.body", {
          points: summary?.config.pointsPerReferral ?? 10,
        })}
      </Text>

      <View style={styles.codeBox}>
        <Text style={styles.codeLabel}>{t("referral.code.label")}</Text>
        <Text style={styles.code} selectable>
          {summary?.code ?? "—"}
        </Text>
      </View>
      <MyAppButton
        title={t("referral.share.button")}
        onPress={handleShare}
        disabled={!summary?.code}
        marginTop={RFPercentage(1.8)}
      />
    </View>
  );

  const renderStats = () => {
    if (!summary) return null;
    const pending = summary.referrals.pending + summary.referrals.qualified;
    const stats = [
      { label: t("referral.stats.points"), value: summary.points },
      { label: t("referral.stats.successful"), value: summary.lifetimeReferrals },
      { label: t("referral.stats.pending"), value: pending },
    ];
    return (
      <View style={styles.statsRow}>
        {stats.map((stat) => (
          <View key={stat.label} style={[styles.statCard, cardStyle]}>
            <Text style={[styles.statValue, { color: accent }]}>{stat.value}</Text>
            <Text style={[styles.statLabel, { color: theme.darkGrey2 }]}>{stat.label}</Text>
          </View>
        ))}
      </View>
    );
  };

  const renderProgress = () => {
    if (!summary) return null;
    const next = summary.nextMilestone;
    const progress = next ? Math.min(summary.points / next.cost, 1) : 1;
    return (
      <View style={[styles.card, cardStyle]}>
        <Text style={[styles.cardTitle, { color: theme.heading }]}>
          {next
            ? t("referral.progress.toNext", {
                remaining: next.cost - summary.points,
                reward: t(`referral.rewards.${next.rewardId}.title`),
              })
            : t("referral.progress.allUnlocked")}
        </Text>
        <View style={[styles.track, { backgroundColor: isDark ? "#1E293B" : Colors.primaryAlpha10 }]}>
          <View style={[styles.fill, { width: `${progress * 100}%`, backgroundColor: accent }]} />
        </View>
        <Text style={[styles.cardSub, { color: theme.darkGrey2 }]}>
          {next
            ? t("referral.progress.points", { points: summary.points, cost: next.cost })
            : t("referral.progress.pointsOnly", { points: summary.points })}
        </Text>
        {summary.referrals.qualified > 0 && (
          <Text style={[styles.cardSub, { color: theme.darkGrey2 }]}>
            {t("referral.progress.onHold", {
              count: summary.referrals.qualified,
              hours: summary.config.holdHours,
            })}
          </Text>
        )}
      </View>
    );
  };

  const renderRewards = () => {
    if (!summary) return null;
    return (
      <View style={[styles.card, cardStyle]}>
        <Text style={[styles.sectionTitle, { color: theme.heading }]}>
          {t("referral.rewards.title")}
        </Text>
        {summary.rewards.map((reward) => {
          const affordable = summary.points >= reward.cost;
          return (
            <View key={reward.id} style={[styles.rewardRow, { borderColor: theme.border }]}>
              <View style={[styles.costPill, { backgroundColor: isDark ? Colors.primary2Alpha20 : Colors.primaryAlpha08 }]}>
                <Text style={[styles.costText, { color: accent }]}>
                  {t("referral.rewards.cost", { points: reward.cost })}
                </Text>
              </View>
              <View style={styles.rewardText}>
                <Text style={[styles.rewardTitle, { color: theme.heading }]}>
                  {t(`referral.rewards.${reward.id}.title`)}
                </Text>
                <Text style={[styles.rewardDesc, { color: theme.darkGrey2 }]}>
                  {t(`referral.rewards.${reward.id}.desc`)}
                </Text>
              </View>
              {reward.available ? (
                <TouchableOpacity
                  disabled={!affordable || !!redeemingId}
                  onPress={() => handleRedeem(reward)}
                  style={[
                    styles.redeemBtn,
                    { backgroundColor: affordable ? accent : disabledBtnBg },
                  ]}
                >
                  {redeemingId === reward.id ? (
                    <ActivityIndicator size="small" color={Colors.white} />
                  ) : (
                    <Text
                      style={[
                        styles.redeemText,
                        !affordable && { color: disabledBtnText },
                      ]}
                    >
                      {t("referral.rewards.redeem")}
                    </Text>
                  )}
                </TouchableOpacity>
              ) : (
                <Text style={[styles.soon, { color: theme.darkGrey }]}>
                  {t("referral.rewards.comingSoon")}
                </Text>
              )}
            </View>
          );
        })}
        <Text style={[styles.footnote, { color: theme.darkGrey }]}>
          {t("referral.rewards.carryOver")}
        </Text>
      </View>
    );
  };

  const renderBoosts = () => {
    if (!summary) return null;
    return (
      <View style={[styles.card, cardStyle, styles.boostCard]}>
        <View style={[styles.boostIcon, { backgroundColor: isDark ? Colors.primary2Alpha20 : Colors.primaryAlpha10 }]}>
          <Ionicons name="rocket-outline" size={RFPercentage(2.8)} color={accent} />
        </View>
        <View style={styles.boostText}>
          <Text style={[styles.cardTitle, { color: theme.heading }]}>
            {t("referral.boost.credits", { count: summary.boostCredits })}
          </Text>
          <Text style={[styles.cardSub, { color: theme.darkGrey2 }]}>
            {t("referral.boost.creditsBody", { hours: summary.config.boostHours })}
          </Text>
        </View>
        <TouchableOpacity
          disabled={summary.boostCredits < 1}
          onPress={() => setBoostPickerVisible(true)}
          style={[
            styles.redeemBtn,
            { backgroundColor: summary.boostCredits < 1 ? disabledBtnBg : accent },
          ]}
        >
          <Text
            style={[
              styles.redeemText,
              summary.boostCredits < 1 && { color: disabledBtnText },
            ]}
          >
            {t("referral.boost.use")}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderAmbassador = () => {
    if (!summary) return null;
    const threshold = summary.config.ambassadorThreshold;
    const count = Math.min(summary.lifetimeReferrals, threshold);

    // Earned: the badge itself is the heading (no repeated title).
    if (summary.ambassador) {
      return (
        <View style={[styles.card, cardStyle]}>
          <AmbassadorBadge force style={styles.ambassadorEarnedBadge} />
          <Text style={[styles.cardSub, { color: theme.darkGrey2 }]}>
            {t("referral.ambassador.earned")}
          </Text>
        </View>
      );
    }

    return (
      <View style={[styles.card, cardStyle]}>
        <View style={styles.ambassadorHeader}>
          <Text style={[styles.sectionTitle, styles.flex, { color: theme.heading }]}>
            {t("referral.ambassador.title")}
          </Text>
          <Text style={[styles.ambassadorCount, { color: accent }]}>
            {count}/{threshold}
          </Text>
        </View>
        <View style={[styles.track, { backgroundColor: isDark ? "#1E293B" : Colors.primaryAlpha10 }]}>
          <View
            style={[styles.fill, { width: `${(count / threshold) * 100}%`, backgroundColor: accent }]}
          />
        </View>
        <Text style={[styles.cardSub, { color: theme.darkGrey2 }]}>
          {t("referral.ambassador.progress", { count, threshold })}
        </Text>
      </View>
    );
  };

  const renderHowItWorks = () => (
    <View style={[styles.card, cardStyle]}>
      <Text style={[styles.sectionTitle, { color: theme.heading }]}>{t("referral.how.title")}</Text>
      {[1, 2, 3].map((step) => (
        <View key={step} style={styles.stepRow}>
          <View style={[styles.stepDot, { backgroundColor: accent }]}>
            <Text style={styles.stepNum}>{step}</Text>
          </View>
          <Text style={[styles.stepText, { color: theme.darkGrey2 }]}>
            {t(`referral.how.step${step}`, {
              points: summary?.config.pointsPerReferral ?? 10,
            })}
          </Text>
        </View>
      ))}
      <Text style={[styles.footnote, { color: theme.darkGrey }]}>{t("referral.how.fairUse")}</Text>
    </View>
  );

  const renderBody = () => {
    if (loading) {
      return <ActivityIndicator style={styles.loader} color={accent} size="large" />;
    }
    if (error && !summary) {
      return (
        <View style={styles.errorBox}>
          <Text style={[styles.cardSub, styles.center, { color: theme.darkGrey2 }]}>
            {t(referralErrorKey(error))}
          </Text>
          <MyAppButton title={t("referral.retry")} onPress={refresh} marginTop={RFPercentage(2)} width="60%" />
        </View>
      );
    }
    return (
      <>
        {renderHeader()}
        {renderStats()}
        {renderProgress()}
        {renderBoosts()}
        {renderRewards()}
        {renderAmbassador()}
        {summary?.canEnterCode && (
          <TouchableOpacity
            onPress={() => setCodePromptVisible(true)}
            style={[styles.card, cardStyle, styles.codeEntryRow]}
          >
            <Ionicons name="ticket-outline" size={RFPercentage(2.6)} color={accent} />
            <Text style={[styles.cardTitle, styles.flex, { color: theme.heading }]}>
              {t("referral.prompt.title")}
            </Text>
            <Ionicons name="chevron-forward" size={RFPercentage(2.4)} color={theme.darkGrey} />
          </TouchableOpacity>
        )}
        {renderHowItWorks()}
      </>
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.white }]}>
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        backgroundColor="transparent"
        translucent
      />
      <CustomNav showBack title={t("referral.screenTitle")} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={accent} />}
      >
        {renderBody()}
      </ScrollView>

      <ReferralCodePrompt
        visible={codePromptVisible}
        onClose={() => setCodePromptVisible(false)}
        onApplied={refresh}
      />
      <BoostPostPicker
        visible={boostPickerVisible}
        credits={summary?.boostCredits ?? 0}
        onClose={() => setBoostPickerVisible(false)}
        onBoosted={(credits) => summary && setSummary({ ...summary, boostCredits: credits })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { padding: RFPercentage(2), paddingBottom: RFPercentage(6) },
  loader: { marginTop: RFPercentage(20) },
  errorBox: { marginTop: RFPercentage(15), alignItems: "center" },
  center: { textAlign: "center" },
  flex: { flex: 1 },
  hero: {
    borderRadius: RFPercentage(2.5),
    padding: RFPercentage(2.5),
    alignItems: "center",
  },
  heroIcon: {
    width: RFPercentage(6.5),
    height: RFPercentage(6.5),
    borderRadius: RFPercentage(3.25),
    backgroundColor: Colors.rewardGoldTint,
    alignItems: "center",
    justifyContent: "center",
  },
  heroTitle: {
    color: Colors.white,
    fontFamily: "Poppins_700Bold",
    fontSize: RFPercentage(2.6),
    marginTop: RFPercentage(1.4),
    textAlign: "center",
  },
  heroBody: {
    color: "rgba(255,255,255,0.85)",
    fontFamily: "Poppins_400Regular",
    fontSize: RFPercentage(1.75),
    lineHeight: RFPercentage(2.6),
    textAlign: "center",
    marginTop: RFPercentage(0.6),
  },
  codeBox: {
    alignSelf: "stretch",
    marginTop: RFPercentage(2),
    borderRadius: RFPercentage(1.8),
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "rgba(255,255,255,0.6)",
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingVertical: RFPercentage(1.4),
    alignItems: "center",
  },
  codeLabel: {
    color: "rgba(255,255,255,0.75)",
    fontFamily: "Poppins_500Medium",
    fontSize: RFPercentage(1.45),
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  code: {
    color: Colors.white,
    fontFamily: "Poppins_700Bold",
    fontSize: RFPercentage(3.4),
    letterSpacing: 4,
    marginTop: 2,
  },
  statsRow: { flexDirection: "row", gap: RFPercentage(1.2), marginTop: RFPercentage(2) },
  statCard: {
    flex: 1,
    borderRadius: RFPercentage(1.8),
    borderWidth: 1,
    paddingVertical: RFPercentage(1.6),
    alignItems: "center",
  },
  statValue: { fontFamily: "Poppins_700Bold", fontSize: RFPercentage(2.8) },
  statLabel: {
    fontFamily: "Poppins_400Regular",
    fontSize: RFPercentage(1.45),
    textAlign: "center",
    paddingHorizontal: 4,
  },
  card: {
    borderRadius: RFPercentage(2),
    borderWidth: 1,
    padding: RFPercentage(2),
    marginTop: RFPercentage(2),
  },
  cardTitle: { fontFamily: "Poppins_600SemiBold", fontSize: RFPercentage(1.95) },
  cardSub: {
    fontFamily: "Poppins_400Regular",
    fontSize: RFPercentage(1.65),
    lineHeight: RFPercentage(2.4),
    marginTop: RFPercentage(0.6),
  },
  sectionTitle: { fontFamily: "Poppins_600SemiBold", fontSize: RFPercentage(2.1) },
  track: {
    height: RFPercentage(1.2),
    borderRadius: RFPercentage(1),
    overflow: "hidden",
    marginTop: RFPercentage(1.4),
  },
  fill: { height: "100%", borderRadius: RFPercentage(1) },
  rewardRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: RFPercentage(1.5),
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: RFPercentage(1.2),
  },
  costPill: {
    borderRadius: RFPercentage(1.2),
    paddingHorizontal: RFPercentage(1),
    paddingVertical: RFPercentage(0.8),
    minWidth: RFPercentage(8),
    alignItems: "center",
  },
  costText: { fontFamily: "Poppins_700Bold", fontSize: RFPercentage(1.5) },
  rewardText: { flex: 1 },
  rewardTitle: { fontFamily: "Poppins_600SemiBold", fontSize: RFPercentage(1.8) },
  rewardDesc: {
    fontFamily: "Poppins_400Regular",
    fontSize: RFPercentage(1.5),
    lineHeight: RFPercentage(2.2),
    marginTop: 2,
  },
  redeemBtn: {
    borderRadius: RFPercentage(100),
    paddingHorizontal: RFPercentage(1.6),
    paddingVertical: RFPercentage(0.9),
    minWidth: RFPercentage(9),
    alignItems: "center",
  },
  redeemText: { color: Colors.white, fontFamily: "Poppins_600SemiBold", fontSize: RFPercentage(1.55) },
  soon: { fontFamily: "Poppins_500Medium", fontSize: RFPercentage(1.45) },
  footnote: {
    fontFamily: "Poppins_400Regular",
    fontSize: RFPercentage(1.45),
    lineHeight: RFPercentage(2.1),
    marginTop: RFPercentage(1.2),
  },
  boostCard: { flexDirection: "row", alignItems: "center", gap: RFPercentage(1.4) },
  boostIcon: {
    width: RFPercentage(5.5),
    height: RFPercentage(5.5),
    borderRadius: RFPercentage(2.75),
    alignItems: "center",
    justifyContent: "center",
  },
  boostText: { flex: 1 },
  ambassadorHeader: { flexDirection: "row", alignItems: "center" },
  ambassadorCount: { fontFamily: "Poppins_700Bold", fontSize: RFPercentage(1.9) },
  ambassadorEarnedBadge: { alignSelf: "flex-start" },
  codeEntryRow: { flexDirection: "row", alignItems: "center", gap: RFPercentage(1.4) },
  stepRow: { flexDirection: "row", alignItems: "flex-start", marginTop: RFPercentage(1.4) },
  stepDot: {
    width: RFPercentage(3),
    height: RFPercentage(3),
    borderRadius: RFPercentage(1.5),
    alignItems: "center",
    justifyContent: "center",
    marginRight: RFPercentage(1.2),
  },
  // Line box = dot height so the digit centres; Poppins' extra Android font
  // padding otherwise pushes it low.
  stepNum: {
    color: Colors.white,
    fontFamily: "Poppins_600SemiBold",
    fontSize: RFPercentage(1.5),
    lineHeight: RFPercentage(3),
    textAlign: "center",
    textAlignVertical: "center",
    includeFontPadding: false,
  },
  stepText: {
    flex: 1,
    fontFamily: "Poppins_400Regular",
    fontSize: RFPercentage(1.7),
    lineHeight: RFPercentage(2.5),
  },
});

export default Referral;

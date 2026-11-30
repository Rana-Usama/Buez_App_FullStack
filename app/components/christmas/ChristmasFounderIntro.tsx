import React, { useEffect, useRef } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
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
import { Ionicons } from "@expo/vector-icons";
import { ChristmasColors } from "../../config/christmas";
import SnowfallOverlay from "./SnowfallOverlay";
import ChristmasLights, { getLightsStrandHeight } from "./ChristmasLights";

const CONTENT_MAX_WIDTH = 560;

// Mockup shows four benefits ("Early Supporter Recognition" is left out).
const BENEFITS = [
  {
    key: "freeAccess",
    titleKey: "founderIntro.benefit1Title",
    descKey: "founderIntro.benefit1Desc",
  },
  {
    key: "badge",
    titleKey: "founderIntro.benefit2Title",
    descKey: "founderIntro.benefit2Desc",
  },
  {
    key: "premium",
    titleKey: "founderIntro.benefit3Title",
    descKey: "founderIntro.benefit3Desc",
  },
  {
    key: "shape",
    titleKey: "founderIntro.benefit5Title",
    descKey: "founderIntro.benefit5Desc",
  },
];

const C = {
  bg: ChristmasColors.night,
  title: ChristmasColors.white,
  body: ChristmasColors.onNavy,
  gold: ChristmasColors.gold,
  cardBg: "rgba(255,255,255,0.06)",
  cardBorder: "rgba(255,255,255,0.12)",
  track: ChristmasColors.progressTrack,
  iconTile: "rgba(255,255,255,0.08)",
};

type Props = {
  t: (key: string, options?: any) => string;
  loading: boolean;
  claiming: boolean;
  soldOut: boolean;
  total: number;
  filled: number;
  remaining: number;
  yourNumber: number | null;
  /** Animated width ("0%"–"100%") driven by the screen's live stats. */
  progressWidth: Animated.AnimatedInterpolation<string | number>;
  headerOpacity: Animated.Value;
  onClaim: () => void;
  onContinueToPlans: () => void;
};

const BenefitRow: React.FC<{ title: string; desc: string; index: number }> = ({
  title,
  desc,
  index,
}) => {
  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    const config = {
      duration: 420,
      delay: 250 + index * 110,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    };
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, ...config }),
      Animated.timing(slide, { toValue: 0, ...config }),
    ]).start();
  }, [fade, slide, index]);

  return (
    <Animated.View
      style={[
        styles.benefitRow,
        { opacity: fade, transform: [{ translateY: slide }] },
      ]}
    >
      <View style={styles.benefitIcon}>
        <Ionicons name="star" size={RFPercentage(2.4)} color={C.gold} />
      </View>
      <View style={styles.benefitText}>
        <Text style={styles.benefitTitle}>{title}</Text>
        <Text style={styles.benefitDesc}>{desc}</Text>
      </View>
    </Animated.View>
  );
};

const Stat: React.FC<{ value: number; label: string; gold?: boolean }> = ({
  value,
  label,
  gold,
}) => (
  <View style={styles.stat}>
    <Text style={[styles.statValue, gold && { color: C.gold }]}>{value}</Text>
    <Text style={styles.statLabel} numberOfLines={1}>
      {label}
    </Text>
  </View>
);

const ChristmasFounderIntro: React.FC<Props> = ({
  t,
  loading,
  claiming,
  soldOut,
  total,
  filled,
  remaining,
  yourNumber,
  progressWidth,
  headerOpacity,
  onClaim,
  onContinueToPlans,
}) => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const lightsHeight = getLightsStrandHeight(width);
  const footerPaddingBottom = Math.max(
    insets.bottom + RFPercentage(1.5),
    RFPercentage(3),
  );
  const busy = claiming || loading;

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
            paddingTop: insets.top + lightsHeight * 0.95,
            paddingBottom: RFPercentage(16) + insets.bottom,
          },
        ]}
      >
        {/* Hanging lights (scroll away with the content) */}
        <ChristmasLights top={insets.top} />

        <View style={styles.contentWrap}>
          {/* ── Hero ── */}
          <Animated.View style={[styles.hero, { opacity: headerOpacity }]}>
            <View style={styles.pill}>
              <Text style={styles.pillText}>{t("founderIntro.badge")}</Text>
            </View>
            <Text style={styles.title}>{t("founderIntro.title")}</Text>
            <Text style={styles.subtitle}>{t("founderIntro.subtitle")}</Text>
          </Animated.View>

          {/* ── Founder slots ── */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>
                {t("founderIntro.slotsTitle")}
              </Text>
              {!loading && yourNumber != null && (
                <View style={styles.numberPill}>
                  <Text style={styles.numberPillText}>#{yourNumber}</Text>
                </View>
              )}
            </View>

            {loading ? (
              <View style={styles.loader}>
                <ActivityIndicator color={C.gold} />
              </View>
            ) : (
              <>
                <View style={styles.track}>
                  <Animated.View
                    style={[styles.fill, { width: progressWidth }]}
                  />
                </View>

                {soldOut && (
                  <View style={styles.soldOutRow}>
                    <Ionicons
                      name="information-circle"
                      size={RFPercentage(2)}
                      color={C.gold}
                    />
                    <Text style={styles.soldOutText}>
                      {t("founderIntro.soldOutTitle")}
                    </Text>
                  </View>
                )}

                <View style={styles.stats}>
                  <Stat value={total} label={t("founderIntro.slotsTotal")} />
                  <Stat value={filled} label={t("founderIntro.slotsFilled")} />
                  <Stat
                    value={remaining}
                    label={t("founderIntro.slotsRemaining")}
                    gold
                  />
                </View>
              </>
            )}
          </View>

          {/* ── Benefits ── */}
          <Text style={styles.sectionTitle}>
            {t("founderIntro.benefitsTitle")}
          </Text>
          {BENEFITS.map((benefit, index) => (
            <BenefitRow
              key={benefit.key}
              index={index}
              title={t(benefit.titleKey)}
              desc={t(benefit.descKey)}
            />
          ))}
        </View>
      </ScrollView>

      {/* ── Footer CTA ── */}
      <View
        style={[
          styles.footer,
          { backgroundColor: C.bg, paddingBottom: footerPaddingBottom },
        ]}
      >
        <View style={styles.footerInner}>
          <TouchableOpacity
            onPress={soldOut ? onContinueToPlans : onClaim}
            disabled={busy}
            activeOpacity={0.88}
            accessibilityRole="button"
            style={[styles.cta, busy && styles.ctaBusy]}
          >
            {busy ? (
              <ActivityIndicator size="small" color={C.bg} />
            ) : (
              <Text style={styles.ctaText}>
                {soldOut ? t("founderIntro.soldOutCta") : t("founderIntro.cta")}
              </Text>
            )}
          </TouchableOpacity>
          <Text style={styles.ctaNote}>
            {soldOut
              ? t("founderIntro.soldOutDesc")
              : t("founderIntro.ctaNote")}
          </Text>
        </View>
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

  hero: { alignItems: "center", marginTop: RFPercentage(1) },
  pill: {
    backgroundColor: C.gold,
    borderRadius: 999,
    paddingHorizontal: RFPercentage(2),
    paddingVertical: RFPercentage(0.6),
  },
  pillText: {
    color: C.bg,
    fontSize: RFPercentage(1.5),
    fontFamily: "Poppins_600SemiBold",
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  title: {
    marginTop: RFPercentage(2),
    color: C.title,
    fontSize: RFPercentage(3),
    fontFamily: "Poppins_700Bold",
    textAlign: "center",
  },
  subtitle: {
    marginTop: RFPercentage(0.8),
    color: C.body,
    fontSize: RFPercentage(1.9),
    fontFamily: "Poppins_400Regular",
    textAlign: "center",
  },

  card: {
    marginTop: RFPercentage(3.5),
    backgroundColor: C.cardBg,
    borderColor: C.cardBorder,
    borderWidth: 1,
    borderRadius: RFPercentage(2.6),
    padding: RFPercentage(2.4),
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTitle: {
    color: C.title,
    fontSize: RFPercentage(2),
    fontFamily: "Poppins_600SemiBold",
  },
  numberPill: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.gold,
    paddingHorizontal: RFPercentage(1.2),
    paddingVertical: RFPercentage(0.2),
  },
  numberPillText: {
    color: C.gold,
    fontSize: RFPercentage(1.5),
    fontFamily: "Poppins_600SemiBold",
  },
  loader: { paddingVertical: RFPercentage(4) },
  track: {
    marginTop: RFPercentage(2),
    height: RFPercentage(1.6),
    borderRadius: 999,
    backgroundColor: C.track,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: C.gold,
  },
  soldOutRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: RFPercentage(0.8),
    marginTop: RFPercentage(1.5),
  },
  soldOutText: {
    flex: 1,
    color: C.title,
    fontSize: RFPercentage(1.6),
    fontFamily: "Poppins_500Medium",
  },
  stats: {
    flexDirection: "row",
    marginTop: RFPercentage(2),
  },
  stat: { flex: 1, alignItems: "center" },
  statValue: {
    color: C.title,
    fontSize: RFPercentage(2.8),
    fontFamily: "Poppins_700Bold",
  },
  statLabel: {
    color: C.body,
    fontSize: RFPercentage(1.6),
    fontFamily: "Poppins_400Regular",
  },

  sectionTitle: {
    marginTop: RFPercentage(4),
    marginBottom: RFPercentage(1.5),
    color: C.title,
    fontSize: RFPercentage(2.2),
    fontFamily: "Poppins_600SemiBold",
  },
  benefitRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: RFPercentage(1.6),
  },
  benefitIcon: {
    width: RFPercentage(5.6),
    height: RFPercentage(5.6),
    borderRadius: RFPercentage(1.4),
    backgroundColor: C.iconTile,
    alignItems: "center",
    justifyContent: "center",
  },
  benefitText: { flex: 1, marginLeft: RFPercentage(2) },
  benefitTitle: {
    color: C.title,
    fontSize: RFPercentage(2),
    fontFamily: "Poppins_600SemiBold",
  },
  benefitDesc: {
    marginTop: RFPercentage(0.2),
    color: C.body,
    fontSize: RFPercentage(1.7),
    lineHeight: RFPercentage(2.6),
    fontFamily: "Poppins_400Regular",
    opacity: 0.85,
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
  footerInner: { width: "100%", maxWidth: CONTENT_MAX_WIDTH },
  cta: {
    height: RFPercentage(7),
    borderRadius: RFPercentage(2.2),
    backgroundColor: C.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaBusy: { opacity: 0.85 },
  ctaText: {
    color: C.bg,
    fontSize: RFPercentage(2.1),
    fontFamily: "Poppins_600SemiBold",
  },
  ctaNote: {
    marginTop: RFPercentage(1.2),
    color: C.body,
    opacity: 0.75,
    fontSize: RFPercentage(1.5),
    fontFamily: "Poppins_400Regular",
    textAlign: "center",
  },
});

export default ChristmasFounderIntro;

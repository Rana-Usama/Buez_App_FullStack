import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { RFPercentage } from "react-native-responsive-fontsize";
import { useTranslation } from "react-i18next";
import Toast from "react-native-toast-message";
import Colors from "../../config/Colors";
import { useBoostCredits } from "../../hooks/useBoostCredits";
import { boostPost, ReferralError, referralErrorKey } from "../../services/Referral.service";
import { formatBoostEnd } from "./boost";

const BOOST_HOURS = 24;

/**
 * True once the user has had a Post Boost credit while the screen is open.
 * Latched, so the tile stays (showing "Boosted") after the last credit is spent.
 */
export const useShowBoostTile = () => {
  const credits = useBoostCredits();
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (credits > 0) setShow(true);
  }, [credits]);
  return show;
};

/**
 * "Boost" action tile for the post-success screen (sits next to the Share
 * tile). Rendered by the screen only while the user has a Post Boost credit;
 * after boosting it stays visible and shows until when.
 */
const BoostTile: React.FC<{ postId: string; style?: object }> = ({ postId, style }) => {
  const { t, i18n } = useTranslation();
  const [boosting, setBoosting] = useState(false);
  const [boostedUntil, setBoostedUntil] = useState<Date | null>(null);

  const handleBoost = async () => {
    if (boosting || boostedUntil) return;
    setBoosting(true);
    try {
      const result = await boostPost(postId);
      setBoostedUntil(new Date(result.boostedUntil));
    } catch (e) {
      Toast.show({
        type: "error",
        text1: t("referral.boost.failedTitle"),
        text2: t(referralErrorKey(e instanceof ReferralError ? e.code : "unknown")),
      });
    } finally {
      setBoosting(false);
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={handleBoost}
      disabled={boosting || !!boostedUntil}
      style={[styles.tile, style]}
    >
      <View style={styles.icon}>
        {boosting ? (
          <ActivityIndicator size="small" color={Colors.primary} />
        ) : (
          <Ionicons
            name={boostedUntil ? "checkmark" : "rocket"}
            size={RFPercentage(2.6)}
            color={Colors.primary}
          />
        )}
      </View>
      <Text style={styles.label} numberOfLines={1}>
        {boostedUntil ? t("successScreen.v2.boosted") : t("successScreen.v2.boost")}
      </Text>
      <Text style={styles.caption} numberOfLines={2}>
        {boostedUntil
          ? t("successScreen.v2.boostedCaption", {
              time: formatBoostEnd(boostedUntil, i18n.language),
            })
          : t("successScreen.v2.boostCaption", { hours: BOOST_HOURS })}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    alignItems: "center",
    paddingVertical: RFPercentage(1.8),
    paddingHorizontal: RFPercentage(1),
    borderRadius: RFPercentage(1.8),
    backgroundColor: "rgba(255,233,168,0.16)",
    borderWidth: 1,
    borderColor: "rgba(255,233,168,0.55)",
  },
  icon: {
    width: RFPercentage(5.2),
    height: RFPercentage(5.2),
    borderRadius: RFPercentage(2.6),
    backgroundColor: Colors.rewardGoldTint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: RFPercentage(1),
  },
  label: { color: Colors.white, fontFamily: "Poppins_600SemiBold", fontSize: RFPercentage(1.75) },
  caption: {
    color: Colors.whiteAlpha90,
    fontFamily: "Poppins_400Regular",
    fontSize: RFPercentage(1.35),
    textAlign: "center",
    marginTop: 2,
  },
});

export default BoostTile;

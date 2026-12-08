import React, { useEffect, useState } from "react";
import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { RFPercentage } from "react-native-responsive-fontsize";
import { useTranslation } from "react-i18next";
import { doc, getDoc } from "firebase/firestore";
import { FIREBASE_DB } from "../../../firebaseConfig";
import Colors from "../../config/Colors";

// Session cache: the badge never goes away once earned, so a positive result
// never needs a re-read; negatives are re-checked on the next app start.
const cache = new Map<string, boolean>();
const inflight = new Map<string, Promise<boolean>>();

const fetchAmbassador = (uid: string): Promise<boolean> => {
  if (cache.has(uid)) return Promise.resolve(cache.get(uid) as boolean);
  if (!inflight.has(uid)) {
    inflight.set(
      uid,
      getDoc(doc(FIREBASE_DB, "referralAccounts", uid))
        .then((snap) => snap.exists() && snap.data()?.ambassador === true)
        .catch(() => false)
        .then((value) => {
          cache.set(uid, value);
          inflight.delete(uid);
          return value;
        }),
    );
  }
  return inflight.get(uid) as Promise<boolean>;
};

/** Mark the current user as Ambassador right after the summary says so. */
export const primeAmbassadorCache = (uid: string, ambassador: boolean) => {
  cache.set(uid, ambassador);
};

export const useIsAmbassador = (uid?: string | null) => {
  const [value, setValue] = useState(() => (uid ? cache.get(uid) === true : false));
  useEffect(() => {
    let active = true;
    if (!uid) return;
    fetchAmbassador(uid).then((v) => active && setValue(v));
    return () => {
      active = false;
    };
  }, [uid]);
  return value;
};

interface AmbassadorBadgeProps {
  /** Shows the badge only if this user is an Ambassador. */
  userId?: string | null;
  /** Skip the lookup (e.g. the rewards screen already knows). */
  force?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Permanent "Büez Ambassador" pill — earned by successful referrals, never spent. */
const AmbassadorBadge: React.FC<AmbassadorBadgeProps> = ({ userId, force, style }) => {
  const { t } = useTranslation();
  const isAmbassador = useIsAmbassador(force ? null : userId);
  if (!force && !isAmbassador) return null;

  return (
    <View style={[styles.pill, style]}>
      <Ionicons name="ribbon" size={RFPercentage(1.7)} color={Colors.primary} />
      <Text style={styles.text}>{t("referral.ambassador.badge")}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: Colors.rewardGoldTint,
    borderRadius: RFPercentage(100),
    paddingHorizontal: RFPercentage(1.2),
    paddingVertical: RFPercentage(0.45),
    gap: 4,
  },
  text: {
    color: Colors.primary,
    fontFamily: "Poppins_600SemiBold",
    fontSize: RFPercentage(1.45),
  },
});

export default AmbassadorBadge;

import { useEffect, useRef } from "react";
import { Linking } from "react-native";
import * as SecureStore from "expo-secure-store";
import Toast from "react-native-toast-message";
import i18n from "../translation/i18n";
import { FIREBASE_AUTH } from "../../firebaseConfig";
import { extractInviteCode } from "../config/referral";
import {
  applyPendingReferralCode,
  onInviteeRewarded,
  referralErrorKey,
  savePendingReferralCode,
} from "../services/Referral.service";
import { navigate } from "../router/navigationRef";

let applying = false;

/**
 * Applies a stored referral code (from an invite link or the signup form) for
 * the signed-in user and shows the outcome. Returns true when a code was
 * applied. Safe to call often: it is a no-op without a stored code.
 */
export const applyPendingReferralWithFeedback = async (
  fromLink = false,
): Promise<boolean> => {
  if (applying || !FIREBASE_AUTH.currentUser) return false;
  // Logout never signs out of Firebase here — the SecureStore flag is the truth.
  if ((await SecureStore.getItemAsync("loggedOut")) === "true") return false;

  applying = true;
  try {
    const result = await applyPendingReferralCode();
    if (!result.code) return false;

    if (result.applied) {
      Toast.show({
        type: "success",
        text1: i18n.t("referral.toast.appliedTitle"),
        text2: i18n.t("referral.toast.appliedBody"),
      });
      return true;
    }
    if (result.error && result.error !== "network") {
      Toast.show({
        type: "error",
        text1: i18n.t("referral.toast.notAppliedTitle"),
        text2: i18n.t(referralErrorKey(result.error)),
      });
    } else if (fromLink) {
      // Offline: kept for the next attempt.
      Toast.show({
        type: "info",
        text1: i18n.t("referral.toast.savedTitle", { code: result.code }),
        text2: i18n.t("referral.toast.savedBody"),
      });
    }
    return false;
  } finally {
    applying = false;
  }
};

/**
 * Listens for invite links (buez://invite/CODE, https://<server>/invite/CODE).
 * The code is stored first; a signed-in user gets it applied right away,
 * anyone else on their first visit to Home after signing up (see
 * useReferralOnboarding). Mounted once in App.tsx.
 */
export const useReferralInvites = () => {
  const handled = useRef<string | null>(null);

  useEffect(() => {
    const handleUrl = async (url: string | null) => {
      const code = extractInviteCode(url);
      if (!code || handled.current === url) return;
      handled.current = url;
      await savePendingReferralCode(code);

      const signedIn =
        !!FIREBASE_AUTH.currentUser &&
        (await SecureStore.getItemAsync("loggedOut")) !== "true";

      if (signedIn) {
        applyPendingReferralWithFeedback(true);
      } else {
        Toast.show({
          type: "info",
          text1: i18n.t("referral.toast.savedTitle", { code }),
          text2: i18n.t("referral.toast.savedBody"),
        });
      }
    };

    Linking.getInitialURL()
      .then(handleUrl)
      .catch(() => {});
    const subscription = Linking.addEventListener("url", ({ url }) =>
      handleUrl(url),
    );
    return () => subscription.remove();
  }, []);

  // The invited user's first post/application just earned their free Boost.
  useEffect(
    () =>
      onInviteeRewarded(({ boostCredits }) => {
        Toast.show({
          type: "reward",
          text1: i18n.t("referral.rewardToast.title"),
          text2: i18n.t("referral.rewardToast.body", { count: boostCredits }),
          visibilityTime: 8000,
          props: { actionLabel: i18n.t("referral.rewardToast.action") },
          onPress: () => {
            Toast.hide();
            navigate("Referral", { openBoost: true });
          },
        });
      }),
    [],
  );
};

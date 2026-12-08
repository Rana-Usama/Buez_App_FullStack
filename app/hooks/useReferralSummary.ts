import { useCallback, useEffect, useRef, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { FIREBASE_AUTH } from "../../firebaseConfig";
import { REFERRAL_PROMPT_DONE_KEY } from "../config/referral";
import {
  fetchReferralSummary,
  ReferralError,
} from "../services/Referral.service";
import { ReferralErrorCode, ReferralSummary } from "../types/referral.types";
import { applyPendingReferralWithFeedback } from "./useReferralInvites";
import { isClarityEnabled, useAnalyticsConsent } from "../observability";

/** Referral summary for the Invite & Rewards screen. */
export const useReferralSummary = () => {
  const [summary, setSummary] = useState<ReferralSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<ReferralErrorCode | null>(null);
  const mounted = useRef(true);

  useEffect(
    () => () => {
      mounted.current = false;
    },
    [],
  );

  const load = useCallback(async (mode: "initial" | "refresh" | "silent") => {
    if (mode === "refresh") setRefreshing(true);
    try {
      const data = await fetchReferralSummary();
      if (!mounted.current) return;
      setSummary(data);
      setError(null);
    } catch (e) {
      if (!mounted.current) return;
      setError(e instanceof ReferralError ? e.code : "unknown");
    } finally {
      if (mounted.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    load("initial");
  }, [load]);

  return {
    summary,
    setSummary,
    loading,
    refreshing,
    error,
    refresh: () => load("refresh"),
    reloadSilently: () => load("silent"),
  };
};

/**
 * Home-screen onboarding: applies a stored code (invite link / signup form),
 * otherwise asks new accounts once for a referral code. After the question is
 * answered, or the account can no longer use a code, it never calls again.
 */
export const useReferralOnboarding = () => {
  const [promptVisible, setPromptVisible] = useState(false);
  const checked = useRef(false);

  useEffect(() => {
    if (checked.current) return;
    checked.current = true;

    const run = async () => {
      const uid = FIREBASE_AUTH.currentUser?.uid;
      if (!uid) return;
      const doneKey = `${REFERRAL_PROMPT_DONE_KEY}_${uid}`;
      try {
        if ((await SecureStore.getItemAsync(doneKey)) === "true") return;
        if (await applyPendingReferralWithFeedback()) {
          await SecureStore.setItemAsync(doneKey, "true");
          return;
        }
        const summary = await fetchReferralSummary();
        if (summary.canEnterCode) {
          setPromptVisible(true);
        } else {
          await SecureStore.setItemAsync(doneKey, "true");
        }
      } catch {
        // Offline or server issue: ask again next time.
      }
    };
    // Let Home render first.
    const timer = setTimeout(run, 1500);
    return () => clearTimeout(timer);
  }, []);

  // Never stack on top of the analytics-consent question (two RN Modals at
  // once don't show on iOS).
  const { consent, loaded } = useAnalyticsConsent();
  const consentPending = isClarityEnabled() && (!loaded || consent === null);

  const closePrompt = useCallback(async () => {
    setPromptVisible(false);
    const uid = FIREBASE_AUTH.currentUser?.uid;
    if (uid) {
      await SecureStore.setItemAsync(`${REFERRAL_PROMPT_DONE_KEY}_${uid}`, "true");
    }
  }, []);

  return { promptVisible: promptVisible && !consentPending, closePrompt };
};

import axios, { AxiosError } from "axios";
import * as SecureStore from "expo-secure-store";
import DeviceInfo from "react-native-device-info";
import { FIREBASE_AUTH } from "../../firebaseConfig";
import {
  normalizeReferralCode,
  PENDING_REFERRAL_CODE_KEY,
  REFERRAL_ACTIVITY_DONE_KEY,
  REFERRAL_API_URL,
  REFERRAL_CODE_PATTERN,
} from "../config/referral";
import {
  ReferralActivity,
  ReferralErrorCode,
  ReferralStatus,
  ReferralSummary,
} from "../types/referral.types";
import { createLogger } from "../utils/logger";
import { trackEvent } from "../observability/events";

const log = createLogger("Referral.service");

/** Errors the server returns on purpose (4xx) — the user can act on them. */
const KNOWN_ERRORS: ReferralErrorCode[] = [
  "invalid_code",
  "self_referral",
  "already_referred",
  "too_late",
  "not_new",
  "device_used",
  "insufficient_points",
  "reward_unavailable",
  "no_boost_credits",
  "post_not_found",
  "post_not_active",
  "unauthenticated",
];

export class ReferralError extends Error {
  code: ReferralErrorCode;
  constructor(code: ReferralErrorCode) {
    super(code);
    this.code = code;
  }
  /** Retrying later can succeed (offline, server hiccup). */
  get isTransient(): boolean {
    return this.code === "network" || this.code === "unknown";
  }
}

const client = axios.create({ baseURL: REFERRAL_API_URL, timeout: 15000 });

const referralRequest = async <T>(
  action: string,
  body: Record<string, unknown> = {},
): Promise<T> => {
  const user = FIREBASE_AUTH.currentUser;
  if (!user) throw new ReferralError("unauthenticated");

  try {
    const token = await user.getIdToken();
    const { data } = await client.post<T>(`/api/referral/${action}`, body, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return data;
  } catch (error) {
    if (error instanceof ReferralError) throw error;
    const axiosError = error as AxiosError<{ error?: string }>;
    const serverCode = axiosError.response?.data?.error as ReferralErrorCode;

    if (serverCode && KNOWN_ERRORS.includes(serverCode)) {
      throw new ReferralError(serverCode);
    }
    if (!axiosError.response) {
      log.warn(`${action} network error:`, axiosError.message);
      throw new ReferralError("network");
    }
    log.error(axiosError, {
      action,
      status: axiosError.response?.status,
      body: axiosError.response?.data,
    });
    throw new ReferralError("unknown");
  }
};

const getDeviceId = async (): Promise<string> => {
  try {
    return await DeviceInfo.getUniqueId();
  } catch {
    return "";
  }
};

// ── API ──────────────────────────────────────────────────────────────────────

export const fetchReferralSummary = async (): Promise<ReferralSummary> =>
  referralRequest<ReferralSummary>("me", { deviceId: await getDeviceId() });

export const applyReferralCode = async (
  rawCode: string,
): Promise<{ status: ReferralStatus }> => {
  const code = normalizeReferralCode(rawCode);
  if (!REFERRAL_CODE_PATTERN.test(code)) throw new ReferralError("invalid_code");

  const result = await referralRequest<{ ok: boolean; status: ReferralStatus }>(
    "apply",
    { code, deviceId: await getDeviceId() },
  );
  trackEvent("referral_code_applied");
  return result;
};

export const redeemReferralReward = (rewardId: string) =>
  referralRequest<{ ok: boolean; points: number; boostCredits: number }>(
    "redeem",
    { rewardId },
  ).then((result) => {
    trackEvent("referral_reward_redeemed", { reward: rewardId });
    return result;
  });

export const boostPost = (postId: string) =>
  referralRequest<{ ok: boolean; boostedUntil: string; boostCredits: number }>(
    "boost",
    { postId },
  ).then((result) => {
    trackEvent("post_boost_applied");
    return result;
  });

// ── invitee reward event ─────────────────────────────────────────────────────

export type InviteeReward = { boostCredits: number; action: ReferralActivity };
const inviteeRewardListeners = new Set<(reward: InviteeReward) => void>();

/** Fires once, when the user's own referral qualifies and they get their Boost. */
export const onInviteeRewarded = (listener: (reward: InviteeReward) => void) => {
  inviteeRewardListeners.add(listener);
  return () => {
    inviteeRewardListeners.delete(listener);
  };
};

/**
 * Tells the server the user just posted / applied, so a pending referral can
 * qualify. Fire-and-forget: never throws, never blocks the calling flow. Once
 * the server says there is nothing left to qualify, the account stops calling.
 */
export const reportReferralActivity = async (
  action: ReferralActivity,
  refId?: string | null,
): Promise<void> => {
  const uid = FIREBASE_AUTH.currentUser?.uid;
  if (!uid || !refId) return;

  const doneKey = `${REFERRAL_ACTIVITY_DONE_KEY}_${uid}`;
  try {
    if ((await SecureStore.getItemAsync(doneKey)) === "true") return;

    const result = await referralRequest<{
      status: ReferralStatus;
      inviteeReward?: { boostCredits: number };
    }>("activity", { action, refId });
    if (result.status === "qualified" && result.inviteeReward) {
      trackEvent("referral_qualified", { action });
      const reward = { boostCredits: result.inviteeReward.boostCredits, action };
      inviteeRewardListeners.forEach((listener) => listener(reward));
    }
    if (result.status !== "pending_activity") {
      await SecureStore.setItemAsync(doneKey, "true");
    }
  } catch (error) {
    log.warn("reportReferralActivity failed:", (error as Error)?.message);
  }
};

// ── pending code (from an invite link or the signup form) ───────────────────

export const savePendingReferralCode = async (rawCode: string) => {
  const code = normalizeReferralCode(rawCode);
  if (!REFERRAL_CODE_PATTERN.test(code)) return;
  await SecureStore.setItemAsync(PENDING_REFERRAL_CODE_KEY, code);
};

export const getPendingReferralCode = () =>
  SecureStore.getItemAsync(PENDING_REFERRAL_CODE_KEY);

export const clearPendingReferralCode = () =>
  SecureStore.deleteItemAsync(PENDING_REFERRAL_CODE_KEY);

/**
 * Applies a stored code for the signed-in user. The code is kept only when
 * the failure is transient, so a later launch can retry.
 */
export const applyPendingReferralCode = async (): Promise<{
  applied: boolean;
  code: string | null;
  error?: ReferralErrorCode;
}> => {
  const code = await getPendingReferralCode();
  if (!code || !FIREBASE_AUTH.currentUser) return { applied: false, code };

  try {
    await applyReferralCode(code);
    await clearPendingReferralCode();
    return { applied: true, code };
  } catch (error) {
    const referralError =
      error instanceof ReferralError ? error : new ReferralError("unknown");
    if (!referralError.isTransient) await clearPendingReferralCode();
    return { applied: false, code, error: referralError.code };
  }
};

/** i18n key for an error code. */
export const referralErrorKey = (code?: ReferralErrorCode | string) =>
  `referral.errors.${KNOWN_ERRORS.includes(code as ReferralErrorCode) || code === "network" ? code : "unknown"}`;

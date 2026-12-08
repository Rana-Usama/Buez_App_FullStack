/**
 * Referral programme (Invite a Friend) — app-side settings.
 *
 * Points, milestones, reward costs and hold times come from the server
 * (/api/referral/me → `config`, `rewards`), so they can change without a
 * release. Only transport and link parsing live here.
 */

const DEFAULT_REFERRAL_API_URL = "https://buez-server-khaki.vercel.app";

export const REFERRAL_API_URL = (
  process.env.EXPO_PUBLIC_REFERRAL_API_URL || DEFAULT_REFERRAL_API_URL
).replace(/\/+$/, "");

/** Hosts whose /invite/<CODE> links belong to Buez. */
export const INVITE_HOSTS = ["buez-server-khaki.vercel.app"];

/** SecureStore key for a code that arrived before the user could apply it. */
export const PENDING_REFERRAL_CODE_KEY = "pendingReferralCode";

/** SecureStore key prefix: the "Have a referral code?" prompt was answered. */
export const REFERRAL_PROMPT_DONE_KEY = "referralPromptDone";

/** SecureStore key prefix: this account no longer needs activity reports. */
export const REFERRAL_ACTIVITY_DONE_KEY = "referralActivityDone";

export const REFERRAL_CODE_PATTERN = /^[A-Z0-9]{4,12}$/;

export const normalizeReferralCode = (raw?: string | null): string =>
  (raw || "").toUpperCase().replace(/[\s-]/g, "");

/** buez://invite/CODE or https://<invite host>/invite/CODE → CODE */
export const extractInviteCode = (url?: string | null): string | null => {
  if (!url) return null;
  const match =
    url.match(/^buez:\/\/invite\/([A-Za-z0-9-]+)/i) ||
    url.match(/^https?:\/\/([^/?#]+)\/invite\/([A-Za-z0-9-]+)/i);
  if (!match) return null;

  const isHttps = /^https?:/i.test(url);
  if (isHttps && !INVITE_HOSTS.includes(match[1].toLowerCase())) return null;

  const code = normalizeReferralCode(isHttps ? match[2] : match[1]);
  return REFERRAL_CODE_PATTERN.test(code) ? code : null;
};

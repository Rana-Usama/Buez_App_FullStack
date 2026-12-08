export type ReferralStatus =
  | "none"
  | "pending_activity"
  | "qualified"
  | "awarded"
  | "capped"
  | "rejected";

export type ReferralActivity = "post" | "application";

export type ReferralRewardId = "boost_24h" | "premium_7d" | "premium_1m";

export interface ReferralReward {
  id: ReferralRewardId | string;
  cost: number;
  type: "boost_credit" | "premium_days" | string;
  amount: number;
  available: boolean;
}

export interface ReferralSummary {
  code: string | null;
  inviteUrl: string | null;
  points: number;
  boostCredits: number;
  lifetimeReferrals: number;
  ambassador: boolean;
  referrals: {
    pending: number;
    qualified: number;
    awarded: number;
    capped: number;
    rejected: number;
  };
  referredBy: { status: ReferralStatus } | null;
  canEnterCode: boolean;
  nextMilestone: { rewardId: string; cost: number } | null;
  rewards: ReferralReward[];
  config: {
    pointsPerReferral: number;
    holdHours: number;
    ambassadorThreshold: number;
    inviteeBoostCredits: number;
    boostHours: number;
    codeEntryWindowDays: number;
  };
}

/** Error codes returned by /api/referral/* (mapped to `referral.errors.*`). */
export type ReferralErrorCode =
  | "invalid_code"
  | "self_referral"
  | "already_referred"
  | "too_late"
  | "not_new"
  | "device_used"
  | "insufficient_points"
  | "reward_unavailable"
  | "no_boost_credits"
  | "post_not_found"
  | "post_not_active"
  | "unauthenticated"
  | "network"
  | "unknown";

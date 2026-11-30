import { CHRISTMAS_YEARLY_PLAN } from "../config/christmas";

/**
 * TEMPORARY — UI testing for the Christmas Upgrade Plan and My Subscription
 * screens. Set to false (or delete this file and its imports) before release.
 * Only ever active in dev builds; while on, no Stripe / cancel API is called.
 */
export const USE_SUBSCRIPTION_DUMMY_DATA = __DEV__ && true;

/** My Subscription: flip to true to preview the cancelled state. */
export const DUMMY_SUBSCRIPTION_CANCELLED = false;

const DAY = 24 * 60 * 60 * 1000;
const now = Date.now();

/** Upgrade Plan: a monthly subscriber past the intro months ($7.90/mo). */
export const DUMMY_MONTHLY_SUBSCRIBER = {
  planType: "monthly",
  isSubscribed: true,
  isCancelled: false,
  subscriptionId: "dummy_sub_monthly",
  subscriptionStart: new Date(now - 150 * DAY),
  subscriptionEnd: new Date(now + 15 * DAY),
  subscription: { planInterval: "monthly", amountPaid: 7.9, currency: "USD" },
};

/** My Subscription: a Christmas Yearly subscriber in their first year. */
export const DUMMY_CHRISTMAS_YEARLY_SUBSCRIBER = {
  planType: CHRISTMAS_YEARLY_PLAN,
  isSubscribed: true,
  isCancelled: DUMMY_SUBSCRIPTION_CANCELLED,
  subscriptionId: "dummy_sub_christmas_yearly",
  subscriptionStart: new Date(now - 10 * DAY),
  subscriptionEnd: new Date(now + 355 * DAY),
  subscription: {
    planInterval: CHRISTMAS_YEARLY_PLAN,
    amountPaid: 59,
    currency: "USD",
  },
};

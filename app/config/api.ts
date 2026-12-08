/**
 * Base URL of the Buez-Server endpoints used for subscriptions and payments
 * (payment-sheet, withoutTrial-/yearly-subscription, upgrade-plan,
 * cancel-subscription).
 *
 * Defaults to production. To test against the Stripe test-mode server, set in
 * .env (and restart Metro with --clear):
 *   EXPO_PUBLIC_PAYMENTS_API_URL=https://<test-project>.vercel.app
 *   EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
 * Both must point at the same Stripe mode. Remove both before a release build.
 *
 * Notifications, sharing and deep links keep using the production server.
 */
const DEFAULT_PAYMENTS_API_URL = "https://buez-server-khaki.vercel.app";

export const PAYMENTS_API_URL = (
  process.env.EXPO_PUBLIC_PAYMENTS_API_URL || DEFAULT_PAYMENTS_API_URL
).replace(/\/+$/, "");

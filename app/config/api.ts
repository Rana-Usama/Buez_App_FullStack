
const DEFAULT_PAYMENTS_API_URL = "https://buez-server-khaki.vercel.app";

export const PAYMENTS_API_URL = (
  process.env.EXPO_PUBLIC_PAYMENTS_API_URL || DEFAULT_PAYMENTS_API_URL
).replace(/\/+$/, "");

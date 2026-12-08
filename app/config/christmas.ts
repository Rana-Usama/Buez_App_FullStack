/**
 * Christmas campaign configuration — single switch for all seasonal UI.
 *
 * Every Christmas element (splash, banners, snow, etc.) must check
 * `isChristmasCampaignActive()` so the whole campaign turns off on its own
 * after `endsAt`, without an app update.
 */

/** Campaign window in the device's local time. Start inclusive, end exclusive. */
export const CHRISTMAS_CAMPAIGN = {
  startsAt: new Date(2026, 11, 20, 0, 0, 0), // 20 Dec 2026, 00:00
  endsAt: new Date(2027, 0, 21, 0, 0, 0), // 21 Jan 2027, 00:00 (campaign ends 20 Jan, 23:59)
} as const;

/**
 * Dev-only override so the seasonal UI can be built and QA'd before the
 * campaign starts. Has no effect in release builds.
 */
const FORCE_CHRISTMAS_IN_DEV = true;

/**
 * Test-build override: `EXPO_PUBLIC_FORCE_CHRISTMAS=true` (set only on the
 * EAS "preview" profile) shows the seasonal UI in release APKs before the
 * campaign starts. Inlined at bundle time; production builds never set it, so
 * they always follow the real dates.
 */
const FORCE_CHRISTMAS_IN_BUILD =
  process.env.EXPO_PUBLIC_FORCE_CHRISTMAS === "true";

export const isChristmasCampaignActive = (now: Date = new Date()): boolean => {
  if ((__DEV__ && FORCE_CHRISTMAS_IN_DEV) || FORCE_CHRISTMAS_IN_BUILD) {
    return true;
  }
  return (
    now.getTime() >= CHRISTMAS_CAMPAIGN.startsAt.getTime() &&
    now.getTime() < CHRISTMAS_CAMPAIGN.endsAt.getTime()
  );
};

/** Seasonal palette (matches the "Buez Christmas" Figma variables). */
export const ChristmasColors = {
  night: "#141A3D",
  navy: "#253275",
  gold: "#E8B84A",
  pine: "#1F6B4F",
  pineLight: "#2E8A62",
  snow: "#F6F8FC",
  onNavy: "#C9CFEE",
  onSnow: "#475569",
  white: "#FFFFFF",
  progressTrack: "rgba(255,255,255,0.15)",
  dotInactive: "#CBD2E6",
  dotInactiveDark: "rgba(255,255,255,0.25)",
  snowDotLight: "#AEB8D9",
  pineTint: "rgba(31,107,79,0.10)",
  pineTintDark: "rgba(46,138,98,0.25)",
  pineOnDark: "#7FD1A8",
  goldTint: "rgba(232,184,74,0.20)",
  goldTintDark: "rgba(232,184,74,0.18)",
  goldOnSnow: "#7A4E2D",
  berry: "#C2333A",
  berryOnDark: "#F2777C",
} as const;

/**
 * Christmas yearly deal ($59 first year, then $79/year), shown on Home,
 * Subscription and the Founder sold-out screen until `endsAt`.
 * Display only: the $59 Stripe price/coupon must be live before release, or
 * checkout will still charge the regular yearly price.
 */
export const CHRISTMAS_YEARLY_DEAL = {
  enabled: true,
  firstYearPrice: { USD: 59, EUR: 59, CHF: 59 },
  /** Exclusive end: the deal's last day is 20 Jan 2027, same as the campaign. */
  endsAt: new Date(2027, 0, 21, 0, 0, 0),
} as const;

/**
 * Plan type of the Christmas Yearly subscription. It is its OWN plan,
 * separate from the regular "yearly" plan — never infer it from "yearly".
 * The backend must save this value as `planType` for Christmas Yearly buyers.
 */
export const CHRISTMAS_YEARLY_PLAN = "christmasYearly";

/** True only for users on the Christmas Yearly plan (not regular yearly). */
export const isChristmasYearlyPlan = (userData: any): boolean =>
  (userData?.planType || userData?.subscription?.planInterval) ===
  CHRISTMAS_YEARLY_PLAN;

/** Deal switched on and not past its last day (20 Jan). */
export const isChristmasYearlyDealActive = (now = new Date()) =>
  CHRISTMAS_YEARLY_DEAL.enabled && now < CHRISTMAS_YEARLY_DEAL.endsAt;

/**
 * Offer id the server knows the deal by (Buez-Server `XMAS_DEAL.id`). The app
 * only REQUESTS it; the server checks its own UTC window + eligibility, applies
 * the one-time Stripe coupon ($59 first year, then $79) and answers with
 * `appliedOffer`, or refuses with OFFER_EXPIRED / ALREADY_SUBSCRIBED.
 */
export const CHRISTMAS_YEARLY_OFFER_ID = "xmas2026_yearly";

/** Offer to send with a yearly checkout: only while campaign AND deal run. */
export const getChristmasYearlyOffer = (
  now: Date = new Date(),
): string | undefined =>
  isChristmasCampaignActive(now) && isChristmasYearlyDealActive(now)
    ? CHRISTMAS_YEARLY_OFFER_ID
    : undefined;

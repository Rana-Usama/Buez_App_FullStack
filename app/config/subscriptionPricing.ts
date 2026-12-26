export type PlanCurrency = "USD" | "EUR" | "CHF";

export type PlanId = "monthly" | "yearly";

export const SUBSCRIPTION_PRICES: Record<
  PlanId,
  Record<PlanCurrency, number>
> = {
  monthly: { USD: 7.9, EUR: 7.9, CHF: 7.9 },
  yearly: { USD: 79, EUR: 79, CHF: 79 },
};

export const INTRO_DISCOUNT = 4.0;

/** Number of discounted monthly billing cycles. */
export const INTRO_MONTHS = 3;

/** Tolerance for float comparisons on currency amounts (half a cent). */
const AMOUNT_EPSILON = 0.005;

/** Keeps derived amounts free of float noise (7.9 - 4 = 3.9000000000000004). */
const roundToCents = (amount: number): number =>
  Math.round((amount + Number.EPSILON) * 100) / 100;

/** Base amount for a plan in the given currency (falls back to USD). */
export const getPlanAmount = (planId: PlanId, currency: string): number =>
  SUBSCRIPTION_PRICES[planId]?.[currency as PlanCurrency] ??
  SUBSCRIPTION_PRICES[planId].USD;

/** Discounted monthly amount for the first INTRO_MONTHS cycles. */
export const getIntroMonthlyAmount = (currency: string): number =>
  roundToCents(Math.max(getPlanAmount("monthly", currency) - INTRO_DISCOUNT, 0));

export const getRegularYearlyEquivalent = (currency: string): number =>
  getPlanAmount("monthly", currency) * 12;

export const getFirstYearMonthlyCost = (currency: string): number => {
  const standard = getPlanAmount("monthly", currency);
  const intro = getIntroMonthlyAmount(currency);
  return roundToCents(
    intro * INTRO_MONTHS + standard * Math.max(12 - INTRO_MONTHS, 0),
  );
};

export const getYearlySavings = (
  currency: string,
): { amount: number; percentage: number } => {
  const regularYearly = getRegularYearlyEquivalent(currency);
  const yearlyPrice = getPlanAmount("yearly", currency);
  const amount = Math.max(regularYearly - yearlyPrice, 0);
  const percentage = regularYearly > 0 ? (amount / regularYearly) * 100 : 0;
  return { amount, percentage };
};

export const parseSubscriptionDate = (value: any): Date | null => {
  if (!value) return null;
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === "object") {
    if (typeof value.toDate === "function") {
      try {
        const converted = value.toDate();
        return isNaN(converted.getTime()) ? null : converted;
      } catch {
        return null;
      }
    }
    if (typeof value.seconds === "number") {
      return new Date(value.seconds * 1000);
    }
    return null;
  }
  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value);
    return isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
};

/** Adds whole months to a date, clamping the day for shorter months. */
const addMonths = (date: Date, months: number): Date => {
  const result = new Date(date.getTime());
  const day = result.getDate();
  result.setMonth(result.getMonth() + months);
  // e.g. Jan 31 + 1 month must not roll over into March.
  if (result.getDate() < day) result.setDate(0);
  return result;
};

export const getIntroPeriodEnd = (subscriptionStart: any): Date | null => {
  const start = parseSubscriptionDate(subscriptionStart);
  return start ? addMonths(start, INTRO_MONTHS) : null;
};

/** True when `at` still falls inside the INTRO_MONTHS promotional window. */
export const isWithinIntroPeriod = (
  subscriptionStart: any,
  at: Date = new Date(),
): boolean => {
  const introEnd = getIntroPeriodEnd(subscriptionStart);
  return introEnd ? at.getTime() < introEnd.getTime() : false;
};

export const getRemainingIntroCycles = (
  subscriptionStart: any,
  at: Date = new Date(),
): number | null => {
  const start = parseSubscriptionDate(subscriptionStart);
  if (!start) return null;

  let elapsed = 0;
  while (
    elapsed < INTRO_MONTHS &&
    addMonths(start, elapsed + 1).getTime() <= at.getTime()
  ) {
    elapsed++;
  }
  return Math.max(INTRO_MONTHS - elapsed, 0);
};

export const getForwardYearMonthlyCost = (
  currency: string,
  subscriptionStart: any,
  at: Date = new Date(),
): number => {
  const remaining = getRemainingIntroCycles(subscriptionStart, at);
  if (remaining === null) return getFirstYearMonthlyCost(currency);

  const introCycles = Math.min(Math.max(remaining, 0), 12);
  const intro = getIntroMonthlyAmount(currency);
  const standard = getPlanAmount("monthly", currency);
  return roundToCents(intro * introCycles + standard * (12 - introCycles));
};

export const getForwardYearlySavings = (
  currency: string,
  subscriptionStart: any,
  at: Date = new Date(),
): { monthlyBaseline: number; amount: number; percentage: number } => {
  const monthlyBaseline = getForwardYearMonthlyCost(
    currency,
    subscriptionStart,
    at,
  );
  const yearlyPrice = getPlanAmount("yearly", currency);
  const amount = roundToCents(Math.max(monthlyBaseline - yearlyPrice, 0));
  const percentage =
    monthlyBaseline > 0 ? (amount / monthlyBaseline) * 100 : 0;
  return { monthlyBaseline, amount, percentage };
};

export type MonthlyPricingInput = {
  /** userData.planType / userData.subscription.planInterval */
  planType?: string | null;
  /** userData.subscriptionStart (Firestore Timestamp / ISO string / epoch) */
  subscriptionStart?: any;
  /** userData.subscription.amountPaid — what Stripe actually billed. */
  amountPaid?: any;
  /** userData.subscription.currency — the billing currency, if known. */
  amountCurrency?: string | null;
  /** Locale-derived currency, used when the billing currency is unknown. */
  fallbackCurrency: string;
};

export type MonthlyPricingInfo = {
  /** The user is inside the promotional window (monthly plans only). */
  isIntroPricing: boolean;
  /** What the user is billed right now. */
  currentAmount: number;
  /** Currency for currentAmount. */
  currentCurrency: string;
  /** What the plan renews at once the promo ends. */
  standardAmount: number;
  /** Currency for standardAmount. */
  standardCurrency: string;
  /** Promotional amount for a brand-new subscriber. */
  introAmount: number;
  /** Number of promotional cycles. */
  introMonths: number;
  /** When the promo ends, when the start date is known. */
  introEndsAt: Date | null;
};

export const resolveMonthlyPricing = ({
  planType,
  subscriptionStart,
  amountPaid,
  amountCurrency,
  fallbackCurrency,
}: MonthlyPricingInput): MonthlyPricingInfo => {
  const standardAmount = getPlanAmount("monthly", fallbackCurrency);
  const introAmount = getIntroMonthlyAmount(fallbackCurrency);
  const introEndsAt = getIntroPeriodEnd(subscriptionStart);

  const base: MonthlyPricingInfo = {
    isIntroPricing: false,
    currentAmount: standardAmount,
    currentCurrency: fallbackCurrency,
    standardAmount,
    standardCurrency: fallbackCurrency,
    introAmount,
    introMonths: INTRO_MONTHS,
    introEndsAt,
  };

  // Christmas Yearly ("christmasYearly") is a yearly plan too.
  if (planType === "yearly" || planType === "christmasYearly") return base;

  const billedAmount =
    typeof amountPaid === "number" && amountPaid > 0 ? amountPaid : null;
  const billedCurrency = (amountCurrency || fallbackCurrency).toUpperCase();

  if (billedAmount !== null) {
    return {
      ...base,
      isIntroPricing: billedAmount < standardAmount - AMOUNT_EPSILON,
      currentAmount: billedAmount,
      currentCurrency: billedCurrency,
    };
  }

  const isIntroPricing = isWithinIntroPeriod(subscriptionStart);
  return {
    ...base,
    isIntroPricing,
    currentAmount: isIntroPricing ? introAmount : standardAmount,
  };
};

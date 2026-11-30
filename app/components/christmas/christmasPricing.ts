import * as Localization from "expo-localization";
import {
  CHRISTMAS_YEARLY_DEAL,
  isChristmasYearlyDealActive,
} from "../../config/christmas";
import {
  getPlanAmount,
  getYearlySavings,
  PlanCurrency,
} from "../../config/subscriptionPricing";
import { formatCurrency, getCurrencyFromLocale } from "../../utils/getCurrency";

export const getUserCurrency = () =>
  getCurrencyFromLocale(Localization.locale) as PlanCurrency;

/** "$79.00" → "$79"; keeps cents when there are any ("$3.90"). */
export const formatPrice = (amount: number, currency: string) => {
  const text = formatCurrency(amount, currency) as string;
  return Number.isInteger(amount) ? text.replace(/[.,]00(?!\d)/, "") : text;
};

/** Plain amount without currency symbol, e.g. "79" / "3.90" (design copy). */
export const formatAmount = (amount: number) =>
  Number.isInteger(amount) ? String(amount) : amount.toFixed(2);

/**
 * Last day of the yearly deal, day-first like the design ("20 Jan"); English
 * uses en-GB so it isn't "Jan 6". endsAt is the exclusive midnight after.
 */
export const getDealLastDayLabel = (
  language: string,
  month: "short" | "long" = "short",
) => {
  const lastDay = new Date(CHRISTMAS_YEARLY_DEAL.endsAt.getTime() - 1);
  const locale = language?.startsWith("en") ? "en-GB" : language;
  try {
    return new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month,
    }).format(lastDay);
  } catch {
    return `${lastDay.getDate()}.${lastDay.getMonth() + 1}.`;
  }
};

/** Yearly figures for the Christmas deal, honest while the deal is off. */
export const getYearlyDealView = (currency: PlanCurrency) => {
  const yearlyAmount = getPlanAmount("yearly", currency);
  const dealOn = isChristmasYearlyDealActive();
  const dealAmount =
    CHRISTMAS_YEARLY_DEAL.firstYearPrice[currency] ??
    CHRISTMAS_YEARLY_DEAL.firstYearPrice.USD;
  return {
    dealOn,
    yearlyAmount,
    yearlyPrice: formatPrice(yearlyAmount, currency),
    dealPrice: formatPrice(dealAmount, currency),
    savePercent: dealOn
      ? Math.round((1 - dealAmount / yearlyAmount) * 100)
      : Math.round(getYearlySavings(currency).percentage),
  };
};

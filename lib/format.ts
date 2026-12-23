// lib/format.ts
const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const INR_WHOLE_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const IN_NUM_FORMATTER = new Intl.NumberFormat("en-IN");

const CURRENCY_LOCALES: Record<string, string> = {
  INR: "en-IN",
  USD: "en-US",
  GBP: "en-GB",
  EUR: "de-DE",
  CAD: "en-CA",
  MXN: "es-MX",
  BRL: "pt-BR",
  AED: "en-AE",
  SAR: "ar-SA",
  AUD: "en-AU",
  JPY: "ja-JP",
  SGD: "en-SG",
};

const FORMATTER_CACHE = new Map<string, Intl.NumberFormat>();

function getCurrencyFormatter(
  currency: string,
  locale: string,
  fractionDigits: number
): Intl.NumberFormat {
  const key = `${locale}|${currency}|${fractionDigits}`;
  let fmt = FORMATTER_CACHE.get(key);
  if (!fmt) {
    try {
      fmt = new Intl.NumberFormat(locale, {
        style: "currency",
        currency,
        minimumFractionDigits: fractionDigits,
        maximumFractionDigits: fractionDigits,
      });
    } catch {
      fmt = new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: fractionDigits,
        maximumFractionDigits: fractionDigits,
      });
    }
    FORMATTER_CACHE.set(key, fmt);
  }
  return fmt;
}

function resolveCurrencyOptions(
  currencyOrRules?: string | unknown,
  locale?: string
): { currency: string; locale: string } {
  let curr = "INR";
  let loc = locale;

  if (typeof currencyOrRules === "string" && currencyOrRules.trim()) {
    curr = currencyOrRules.trim().toUpperCase();
  } else if (currencyOrRules && typeof currencyOrRules === "object") {
    const obj = currencyOrRules as { currency?: string; currency_code?: string; locale?: string };
    const candidate = obj.currency || obj.currency_code;
    if (typeof candidate === "string" && candidate.trim()) {
      curr = candidate.trim().toUpperCase();
    }
    if (!loc && typeof obj.locale === "string" && obj.locale.trim()) {
      loc = obj.locale.trim();
    }
  }

  return {
    currency: curr,
    locale: loc || CURRENCY_LOCALES[curr] || "en-IN",
  };
}

export function money(
  value: number | null | undefined,
  currencyOrRules?: string | unknown,
  locale?: string
): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "—";
  }
  const { currency, locale: resolvedLocale } = resolveCurrencyOptions(currencyOrRules, locale);
  if (currency === "INR" && resolvedLocale === "en-IN") {
    return INR_FORMATTER.format(Number(value));
  }
  return getCurrencyFormatter(currency, resolvedLocale, 2).format(Number(value));
}

export function moneyWhole(
  value: number | null | undefined,
  currencyOrRules?: string | unknown,
  locale?: string
): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "—";
  }
  const { currency, locale: resolvedLocale } = resolveCurrencyOptions(currencyOrRules, locale);
  if (currency === "INR" && resolvedLocale === "en-IN") {
    return INR_WHOLE_FORMATTER.format(Math.round(Number(value)));
  }
  return getCurrencyFormatter(currency, resolvedLocale, 0).format(Math.round(Number(value)));
}

export function compactMoney(
  value: number | null | undefined,
  symbol: string = "₹"
): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "—";
  }
  const cleanSymbol = symbol || "₹";
  const n = Number(value);
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";

  if (cleanSymbol === "₹") {
    if (abs >= 1_00_00_000) {
      return `${sign}${cleanSymbol}${(abs / 1_00_00_000).toFixed(2)}Cr`;
    }
    if (abs >= 1_00_000) {
      return `${sign}${cleanSymbol}${(abs / 1_00_000).toFixed(2)}L`;
    }
    if (abs >= 1_000) {
      return `${sign}${cleanSymbol}${(abs / 1_000).toFixed(1)}K`;
    }
    return INR_FORMATTER.format(n);
  }

  if (abs >= 1_000_000_000) {
    return `${sign}${cleanSymbol}${(abs / 1_000_000_000).toFixed(2)}B`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${cleanSymbol}${(abs / 1_000_000).toFixed(2)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${cleanSymbol}${(abs / 1_000).toFixed(1)}K`;
  }
  return `${sign}${cleanSymbol}${abs.toFixed(2)}`;
}

export function num(
  value: number | null | undefined,
  locale: string = "en-IN"
): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "—";
  }
  if (locale === "en-IN") {
    return IN_NUM_FORMATTER.format(Math.round(Number(value)));
  }
  try {
    return new Intl.NumberFormat(locale).format(Math.round(Number(value)));
  } catch {
    return IN_NUM_FORMATTER.format(Math.round(Number(value)));
  }
}

export function pct(
  value: number | null | undefined,
  digits: number = 2
): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "—";
  }
  return `${Number(value).toFixed(digits)}%`;
}

export function ratio(
  value: number | null | undefined,
  digits: number = 2
): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "—";
  }
  return `${Number(value).toFixed(digits)}x`;
}

export const currency = money;
export const indianCompactNumber = compactMoney;

const IST = "Asia/Kolkata";

export function formatDateIN(value: string | number | Date | null | undefined): string {
  if (value === null || value === undefined) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { timeZone: IST, day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateTimeIN(value: string | number | Date | null | undefined): string {
  if (value === null || value === undefined) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", { timeZone: IST, day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

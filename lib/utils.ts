import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import { money, pct, num } from "./format"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(
  val: number | null | undefined,
  currency: string = "INR",
  locale: string = "en-IN"
): string {
  return money(val, currency, locale);
}

export function formatPct(val: number | null | undefined): string {
  return pct(val, 1);
}

export function formatNumber(
  val: number | null | undefined,
  _maxDecimals: number = 0
): string {
  void _maxDecimals;
  return num(val);
}

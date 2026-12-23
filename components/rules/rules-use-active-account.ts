'use client';

import { useActiveAccount as useUnifiedActiveAccount, type AdsAccount, type MarketplaceRules } from '@/lib/useActiveAccount';

export type RulesAdsAccount = AdsAccount;
export type { MarketplaceRules };

/**
 * Unified alias to the app-wide ActiveAccountProvider context so /rules/*
 * shares the exact same account selection, MarketplaceRules (currency/timezone),
 * and instant account-switch reactivity as /campaigns and /recommendations.
 */
export function useActiveAccount() {
  return useUnifiedActiveAccount();
}

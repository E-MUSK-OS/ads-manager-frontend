import { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useActiveAccount } from '@/lib/useActiveAccount';
import {
  getCampaignReport,
  getCampaignSummary,
  getCampaignAlerts,
  getCampaignsMeta,
  syncAdsAccount,
  getSyncStatus,
  bulkAction,
  updateCampaignState,
  updateCampaignBudget,
  duplicateCampaign,
  patchCampaign,
  ApiError,
} from '@/lib/api-client';
import type {
  CampaignItem,
  CampaignReportResponse,
  CampaignSummaryResponse,
  CampaignAlert,
  CampaignState,
  ReportTotals,
} from '@/lib/types/campaign';
import type { MetricKey } from '@/components/campaigns/wizard/helpers';
import { useToast } from '@/components/ui/toast';

export interface FilterState {
  status: string[];
  health: string[];
  targeting_type: string[];
  search: string;
  portfolio?: string;
  bidding_strategy?: string;
  campaign_type?: string;
  delivery_status?: string;
  min_spend?: number;
  max_spend?: number;
  min_sales?: number;
  max_sales?: number;
  min_orders?: number;
  max_orders?: number;
  min_clicks?: number;
  max_clicks?: number;
  min_impressions?: number;
  max_impressions?: number;
  min_cpc?: number;
  max_cpc?: number;
  min_acos?: number;
  max_acos?: number;
  min_roas?: number;
  max_roas?: number;
  min_budget?: number;
  max_budget?: number;
  min_utilization?: number;
  max_utilization?: number;
}

export interface DateRangeState {
  preset: string;
  start: string;
  end: string;
  compare: boolean;
}

export function useCampaignList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { account, accounts, loading: accountLoading, rules, todayInTz, refreshAccounts } = useActiveAccount();
  const { showToast } = useToast();

  const autoSyncedAccountsRef = useRef<Set<number>>(new Set());
  const prevAccountIdRef = useRef<number | null>(account?.id ?? null);

  const highlightId = searchParams.get('highlight') ? Number(searchParams.get('highlight')) : null;
  const [highlightedRowId, setHighlightedRowId] = useState<number | null>(highlightId);

  useEffect(() => {
    if (highlightId) {
      setHighlightedRowId(highlightId);
      const timer = setTimeout(() => {
        setHighlightedRowId(null);
        const sp = new URLSearchParams(window.location.search);
        sp.delete('highlight');
        const newUrl = sp.toString() ? `${pathname}?${sp.toString()}` : pathname;
        router.replace(newUrl, { scroll: false });
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [highlightId, pathname, router]);

  const today = todayInTz();
  const defaultEndDate = today;
  const defaultStartDate = (() => {
    const d = new Date(today);
    d.setDate(d.getDate() - 6);
    return d.toISOString().split('T')[0];
  })();

  const [dateRange, setDateRangeState] = useState<DateRangeState>(() => {
    const start = searchParams.get('start') || defaultStartDate;
    const end = searchParams.get('end') || defaultEndDate;
    const preset = searchParams.get('preset') || 'last_7_days';
    const compare = searchParams.get('compare') === 'true';
    return { preset, start, end, compare };
  });

  const [page, setPage] = useState<number>(() => Number(searchParams.get('page')) || 1);
  const [pageSize, setPageSize] = useState<number>(() => Number(searchParams.get('pageSize')) || 50);
  const [sortField, setSortField] = useState<string>(() => searchParams.get('sort') || 'spend');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>(() => (searchParams.get('dir') === 'asc' ? 'asc' : 'desc'));

  const [filters, setFiltersState] = useState<FilterState>(() => {
    const statusParam = searchParams.getAll('status');
    const healthParam = searchParams.getAll('health');
    const targetingParam = searchParams.getAll('targeting_type');
    const deliveryStatusParam = searchParams.get('delivery_status');

    // When user logs on / navigates without explicit status or delivery_status in URL, default to 'DELIVERING'
    const hasStatusParam = statusParam.length > 0;
    const hasDeliveryParam = deliveryStatusParam !== null;
    const initialDeliveryStatus =
      !hasStatusParam && !hasDeliveryParam ? 'DELIVERING' : (deliveryStatusParam || undefined);

    return {
      status: statusParam,
      health: healthParam,
      targeting_type: targetingParam,
      search: searchParams.get('q') || '',
      portfolio: searchParams.get('portfolio') || undefined,
      bidding_strategy: searchParams.get('bidding_strategy') || undefined,
      campaign_type: searchParams.get('campaign_type') || undefined,
      delivery_status: initialDeliveryStatus,
      min_spend: searchParams.get('min_spend') ? Number(searchParams.get('min_spend')) : undefined,
      max_spend: searchParams.get('max_spend') ? Number(searchParams.get('max_spend')) : undefined,
      min_sales: searchParams.get('min_sales') ? Number(searchParams.get('min_sales')) : undefined,
      max_sales: searchParams.get('max_sales') ? Number(searchParams.get('max_sales')) : undefined,
      min_orders: searchParams.get('min_orders') ? Number(searchParams.get('min_orders')) : undefined,
      max_orders: searchParams.get('max_orders') ? Number(searchParams.get('max_orders')) : undefined,
      min_clicks: searchParams.get('min_clicks') ? Number(searchParams.get('min_clicks')) : undefined,
      max_clicks: searchParams.get('max_clicks') ? Number(searchParams.get('max_clicks')) : undefined,
      min_impressions: searchParams.get('min_impressions') ? Number(searchParams.get('min_impressions')) : undefined,
      max_impressions: searchParams.get('max_impressions') ? Number(searchParams.get('max_impressions')) : undefined,
      min_cpc: searchParams.get('min_cpc') ? Number(searchParams.get('min_cpc')) : undefined,
      max_cpc: searchParams.get('max_cpc') ? Number(searchParams.get('max_cpc')) : undefined,
      min_acos: searchParams.get('min_acos') ? Number(searchParams.get('min_acos')) : undefined,
      max_acos: searchParams.get('max_acos') ? Number(searchParams.get('max_acos')) : undefined,
      min_roas: searchParams.get('min_roas') ? Number(searchParams.get('min_roas')) : undefined,
      max_roas: searchParams.get('max_roas') ? Number(searchParams.get('max_roas')) : undefined,
      min_budget: searchParams.get('min_budget') ? Number(searchParams.get('min_budget')) : undefined,
      max_budget: searchParams.get('max_budget') ? Number(searchParams.get('max_budget')) : undefined,
      min_utilization: searchParams.get('min_utilization') ? Number(searchParams.get('min_utilization')) : undefined,
      max_utilization: searchParams.get('max_utilization') ? Number(searchParams.get('max_utilization')) : undefined,
    };
  });

  // Chart Metric Selection (persist to localStorage, 1 to 4 metrics per Q14)
  const [selectedChartMetrics, setSelectedChartMetrics] = useState<MetricKey[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('agy_campaign_chart_metrics');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length >= 1) {
            return parsed as MetricKey[];
          }
        }
      } catch {}
    }
    return ['spend', 'sales'];
  });

  const toggleChartMetric = useCallback((metric: MetricKey) => {
    setSelectedChartMetrics((prev) => {
      let next: MetricKey[];
      if (prev.includes(metric)) {
        if (prev.length <= 1) {
          next = prev; // Keep at least 1 metric
        } else {
          next = prev.filter((m) => m !== metric);
        }
      } else {
        next = [...prev, metric]; // Allow selecting all metrics
      }
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('agy_campaign_chart_metrics', JSON.stringify(next));
        } catch {}
      }
      return next;
    });
  }, []);

  // Atomic filter updater (Glitch 6: resets page to 1)
  const updateFilters = useCallback((partial: Partial<FilterState>) => {
    setPage(1);
    setFiltersState((prev) => ({ ...prev, ...partial }));
  }, []);

  useEffect(() => {
    const nextId = account?.id ?? null;
    if (prevAccountIdRef.current !== null && nextId !== null && prevAccountIdRef.current !== nextId) {
      setPage(1);
    }
    prevAccountIdRef.current = nextId;
  }, [account?.id]);

  const setDateRange = useCallback((val: DateRangeState | ((prev: DateRangeState) => DateRangeState)) => {
    setPage(1);
    setDateRangeState(val);
  }, []);

  const setFilters = useCallback((val: FilterState | ((prev: FilterState) => FilterState)) => {
    setPage(1);
    setFiltersState(val);
  }, []);

  // Data states
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [totals, setTotals] = useState<ReportTotals | null>(null);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [summaryData, setSummaryData] = useState<CampaignSummaryResponse | null>(null);
  const [granularity, setGranularity] = useState<'daily' | 'weekly' | 'monthly'>(() => {
    const g = searchParams.get('granularity');
    if (g === 'weekly' || g === 'monthly' || g === 'daily') return g;
    return 'daily';
  });
  const [alerts, setAlerts] = useState<CampaignAlert[]>([]);
  const [meta, setMeta] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [error, setError] = useState<ApiError | null>(null);

  // Sync state to URL
  const updateUrl = useCallback(() => {
    const sp = new URLSearchParams();
    if (page > 1) sp.set('page', String(page));
    if (pageSize !== 25) sp.set('pageSize', String(pageSize));
    if (sortField !== 'spend') sp.set('sort', sortField);
    if (sortDir !== 'desc') sp.set('dir', sortDir);
    if (dateRange.preset) sp.set('preset', dateRange.preset);
    if (dateRange.start) sp.set('start', dateRange.start);
    if (dateRange.end) sp.set('end', dateRange.end);
    if (dateRange.compare) sp.set('compare', 'true');
    if (granularity !== 'daily') sp.set('granularity', granularity);
    if (filters.search) sp.set('q', filters.search);
    if (filters.portfolio) sp.set('portfolio', filters.portfolio);
    if (filters.bidding_strategy) sp.set('bidding_strategy', filters.bidding_strategy);
    if (filters.campaign_type) sp.set('campaign_type', filters.campaign_type);
    if (filters.delivery_status) sp.set('delivery_status', filters.delivery_status);

    filters.status.forEach((s) => sp.append('status', s));
    filters.health.forEach((h) => sp.append('health', h));
    filters.targeting_type.forEach((t) => sp.append('targeting_type', t));

    const numericFields: Array<keyof FilterState> = [
      'min_spend', 'max_spend', 'min_sales', 'max_sales',
      'min_orders', 'max_orders', 'min_clicks', 'max_clicks',
      'min_impressions', 'max_impressions', 'min_cpc', 'max_cpc',
      'min_acos', 'max_acos', 'min_roas', 'max_roas',
      'min_budget', 'max_budget', 'min_utilization', 'max_utilization'
    ];
    numericFields.forEach((field) => {
      const val = filters[field];
      if (val !== undefined && val !== null && val !== '') {
        sp.set(field, String(val));
      }
    });

    const newQuery = sp.toString();
    const targetUrl = newQuery ? `${pathname}?${newQuery}` : pathname;
    window.history.replaceState(null, '', targetUrl);
  }, [page, pageSize, sortField, sortDir, dateRange, filters, granularity, pathname]);

  useEffect(() => {
    updateUrl();
  }, [updateUrl]);

  // Stale request abortion (Glitch 5)
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchData = useCallback(async () => {
    if (!account) return;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setError(null);

    const queryParams: Record<string, any> = {
      ads_account_id: account.id,
      page,
      page_size: pageSize,
      sort: sortField,
      dir: sortDir,
      start: dateRange.start,
      end: dateRange.end,
    };

    if (filters.search) queryParams.q = filters.search;
    if (filters.status.length) {
      const realStatus = filters.status.filter((s) => s.toUpperCase() !== 'ALL');
      if (realStatus.length) queryParams.status = realStatus;
    }
    if (filters.health.length) queryParams.health = filters.health;
    if (filters.targeting_type.length) queryParams.targeting_type = filters.targeting_type;
    if (filters.portfolio) queryParams.portfolio = filters.portfolio;
    if (filters.bidding_strategy) queryParams.bidding_strategy = filters.bidding_strategy;
    if (filters.campaign_type) queryParams.campaign_type = filters.campaign_type;
    if (filters.delivery_status && filters.delivery_status.toUpperCase() !== 'ALL') {
      queryParams.delivery_status = filters.delivery_status;
    }

    const numericKeys = [
      'min_spend', 'max_spend', 'min_sales', 'max_sales',
      'min_orders', 'max_orders', 'min_clicks', 'max_clicks',
      'min_impressions', 'max_impressions', 'min_cpc', 'max_cpc',
      'min_acos', 'max_acos', 'min_roas', 'max_roas',
      'min_budget', 'max_budget', 'min_utilization', 'max_utilization'
    ];
    numericKeys.forEach((key) => {
      const val = (filters as any)[key];
      if (val !== undefined && val !== null && val !== '') {
        queryParams[key] = val;
      }
    });

    try {
      const [reportRes, summaryRes, alertsRes, metaRes] = await Promise.all([
        getCampaignReport(queryParams, controller.signal),
        getCampaignSummary(
          {
            ads_account_id: account.id,
            start: dateRange.start,
            end: dateRange.end,
            compare: dateRange.compare,
            granularity: granularity,
          },
          controller.signal
        ),
        getCampaignAlerts(account.id, controller.signal).catch(() => []),
        getCampaignsMeta(account.id, controller.signal).catch(() => null),
      ]);

      setCampaigns(reportRes.items);
      setTotals(reportRes.totals);
      setTotalCount(reportRes.total_count);
      setSummaryData(summaryRes);
      setAlerts(alertsRes);
      if (metaRes) setMeta(metaRes);
      setError(null);
    } catch (err: any) {
      if (err.name === 'AbortError') return;
      if (err instanceof ApiError) {
        setError(err);
      } else {
        setError(new ApiError(err?.message || 'Failed to load campaigns', 500));
      }
    } finally {
      setLoading(false);
    }
  }, [account, page, pageSize, sortField, sortDir, dateRange, filters, granularity]);

  useEffect(() => {
    fetchData();
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchData]);

  const waitForActiveSync = useCallback(async (accountId: number) => {
    for (let i = 0; i < 100; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      try {
        const st = await getSyncStatus(accountId);
        if (st.sync_status !== 'syncing') {
          return st;
        }
      } catch {
        break;
      }
    }
    return null;
  }, []);

  // Auto-sync in background on page open if last_synced_at is > 6 hours old (Phase 0 Q4)
  useEffect(() => {
    if (!account || autoSyncedAccountsRef.current.has(account.id)) return;
    if (account.connection_status !== 'connected') return;

    const isOlderThan6Hours = () => {
      if (!account.last_synced_at) return true;
      const lastSync = new Date(account.last_synced_at).getTime();
      const sixHoursAgo = Date.now() - 6 * 60 * 60 * 1000;
      return lastSync < sixHoursAgo;
    };

    if (account.sync_status === 'syncing') {
      autoSyncedAccountsRef.current.add(account.id);
      waitForActiveSync(account.id).then(async () => {
        await refreshAccounts();
        await fetchData();
      });
      return;
    }

    if (isOlderThan6Hours()) {
      autoSyncedAccountsRef.current.add(account.id);
      syncAdsAccount(account.id, { background: true })
        .then(async (res) => {
          if (res?.sync_status === 'syncing' || res?.status === 'started') {
            await waitForActiveSync(account.id);
          }
          await refreshAccounts();
          await fetchData();
        })
        .catch(async (err) => {
          if (err?.status === 409) {
            await waitForActiveSync(account.id);
          } else if (err?.status !== 429) {
            console.warn('Background auto-sync notification:', err?.message || err);
          }
          await refreshAccounts();
          await fetchData();
        });
    }
  }, [account, refreshAccounts, fetchData, waitForActiveSync]);

  // Sync account
  const handleSync = async () => {
    if (!account || syncing) return;
    setSyncing(true);
    try {
      if (account.sync_status === 'syncing') {
        showToast({
          title: 'Sync in progress',
          message: 'Waiting for the active Amazon sync to finish...',
          type: 'info',
        });
        const finalSt = await waitForActiveSync(account.id);
        await refreshAccounts();
        await fetchData();
        if (finalSt?.last_run?.status === 'awaiting_reports' || (finalSt?.pending_reports_count ?? 0) > 0) {
          showToast({
            title: 'Campaigns synced — metrics queued on Amazon',
            message: 'Performance reports are generating on Amazon servers and will populate automatically once ready.',
            type: 'info',
          });
        } else if (finalSt?.sync_status === 'idle') {
          showToast({ title: 'Sync completed', message: 'Account metrics have been refreshed.', type: 'success' });
        } else if (finalSt?.sync_status === 'failed') {
          showToast({
            title: 'Sync failed',
            message: finalSt.last_run?.error_message || 'Failed to sync with Amazon Ads',
            type: 'error',
          });
        }
        return;
      }
      const res = await syncAdsAccount(account.id, { background: true });
      if (res?.sync_status === 'syncing' || res?.status === 'started') {
        showToast({
          title: 'Sync started',
          message: 'Fetching Amazon Ads campaigns and queuing performance reports...',
          type: 'info',
        });
        const finalSt = await waitForActiveSync(account.id);
        await refreshAccounts();
        await fetchData();
        if (finalSt?.last_run?.status === 'awaiting_reports' || (finalSt?.pending_reports_count ?? 0) > 0) {
          showToast({
            title: 'Campaigns synced — metrics queued on Amazon',
            message: 'Performance reports are generating on Amazon servers and will populate automatically once ready.',
            type: 'info',
          });
        } else if (finalSt?.sync_status === 'idle') {
          showToast({ title: 'Sync completed', message: 'Account metrics have been refreshed.', type: 'success' });
        } else if (finalSt?.sync_status === 'failed') {
          showToast({
            title: 'Sync failed',
            message: finalSt.last_run?.error_message || 'Failed to sync with Amazon Ads',
            type: 'error',
          });
        }
      } else {
        showToast({ title: 'Sync completed', message: 'Account metrics have been refreshed.', type: 'success' });
        await refreshAccounts();
        await fetchData();
      }
    } catch (err: any) {
      if (err?.status === 409) {
        showToast({
          title: 'Sync in progress',
          message: 'Waiting for the active Amazon sync to finish...',
          type: 'info',
        });
        const finalSt = await waitForActiveSync(account.id);
        await refreshAccounts();
        await fetchData();
        if (finalSt?.sync_status === 'idle') {
          showToast({ title: 'Sync completed', message: 'Account metrics have been refreshed.', type: 'success' });
        } else if (finalSt?.sync_status === 'failed') {
          showToast({
            title: 'Sync failed',
            message: finalSt.last_run?.error_message || 'Failed to sync with Amazon Ads',
            type: 'error',
          });
        }
      } else if (err?.status === 429) {
        showToast({
          title: 'Synced recently',
          message: err?.message || 'Synced recently; try again in a few moments',
          type: 'info',
        });
      } else {
        await refreshAccounts();
        await fetchData();
        showToast({
          title: 'Sync failed',
          message: err?.message || 'Failed to sync with Amazon Ads',
          type: 'error',
        });
      }
    } finally {
      setSyncing(false);
    }
  };

  // Optimistic inline patch with rollback
  const patchCampaignInline = useCallback(
    async (id: number, payload: Partial<CampaignItem>) => {
      const original = campaigns.find((c) => c.id === id);
      if (!original) return false;

      setCampaigns((prev) => prev.map((c) => (c.id === id ? { ...c, ...payload } : c)));

      try {
        const updated = await patchCampaign(id, payload as any);
        setCampaigns((prev) => prev.map((c) => (c.id === id ? { ...c, ...updated } : c)));
        showToast({ title: 'Campaign updated', message: 'Changes saved successfully.', type: 'success' });
        return true;
      } catch (err: any) {
        setCampaigns((prev) => prev.map((c) => (c.id === id ? original : c)));
        showToast({ title: 'Update failed', message: err?.message || 'Failed to update campaign', type: 'error' });
        return false;
      }
    },
    [campaigns, showToast]
  );

  // Optimistic status update with rollback & fast sync
  const handleUpdateStatus = async (id: number, newState: CampaignState) => {
    const original = campaigns.find((c) => c.id === id);
    if (!original) return;

    if (original.state === 'ARCHIVED') {
      showToast({ title: 'Archived campaign', message: 'Archived campaigns cannot be modified', type: 'error' });
      return;
    }

    const nextDeliveryStatus =
      newState === 'PAUSED' ? 'PAUSED' : newState === 'ARCHIVED' ? 'ARCHIVED' : 'DELIVERING';

    // 1. Instant optimistic update on campaign state & delivery status
    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              state: newState,
              status_label: newState,
              delivery_status: nextDeliveryStatus,
            }
          : c
      )
    );

    // 2. Instant optimistic update on status counts
    setMeta((prev: any) => {
      if (!prev || !prev.status_counts) return prev;
      const counts = { ...prev.status_counts };
      const oldDelivery = (original.delivery_status || (original.state === 'PAUSED' ? 'PAUSED' : 'DELIVERING')).toUpperCase();
      if (oldDelivery === 'DELIVERING') counts.DELIVERING = Math.max(0, (counts.DELIVERING || 1) - 1);
      else if (oldDelivery === 'OUT_OF_BUDGET') counts.OUT_OF_BUDGET = Math.max(0, (counts.OUT_OF_BUDGET || 1) - 1);
      else if (original.state === 'PAUSED') counts.PAUSED = Math.max(0, (counts.PAUSED || 1) - 1);
      else if (original.state === 'ARCHIVED') counts.ARCHIVED = Math.max(0, (counts.ARCHIVED || 1) - 1);

      if (newState === 'PAUSED') counts.PAUSED = (counts.PAUSED || 0) + 1;
      else if (newState === 'ARCHIVED') counts.ARCHIVED = (counts.ARCHIVED || 0) + 1;
      else counts.DELIVERING = (counts.DELIVERING || 0) + 1;

      return { ...prev, status_counts: counts };
    });

    try {
      const updated = await updateCampaignState(id, newState);
      if (updated) {
        setCampaigns((prev) =>
          prev.map((c) => (c.id === id ? { ...c, ...updated } : c))
        );
      }
      showToast({
        title: 'Status updated',
        message: `Campaign "${original.name}" is now ${newState.toLowerCase()}.`,
        type: 'success',
      });
      // 3. Fast background refresh of report, summary, and meta
      await fetchData();
    } catch (err: any) {
      setCampaigns((prev) => prev.map((c) => (c.id === id ? original : c)));
      showToast({ title: 'Update failed', message: err?.message || 'Failed to update campaign state', type: 'error' });
      await fetchData();
    }
  };

  // Inline budget edit with rollback
  const handleUpdateBudget = async (id: number, newBudget: number) => {
    const original = campaigns.find((c) => c.id === id);
    if (!original) return false;

    if (original.state === 'ARCHIVED') {
      showToast({ title: 'Archived campaign', message: 'Archived campaigns cannot be modified', type: 'error' });
      return false;
    }

    const minB = rules?.min_budget ?? 100.0;
    if (newBudget < minB) {
      showToast({
        title: 'Invalid budget',
        message: `Minimum daily budget is ₹${minB.toFixed(2)}`,
        type: 'error',
      });
      return false;
    }

    setCampaigns((prev) => prev.map((c) => (c.id === id ? { ...c, daily_budget: newBudget } : c)));

    try {
      await updateCampaignBudget(id, newBudget);
      showToast({ title: 'Budget saved', message: `Budget updated to ₹${newBudget.toFixed(2)}`, type: 'success' });
      return true;
    } catch (err: any) {
      setCampaigns((prev) => prev.map((c) => (c.id === id ? original : c)));
      showToast({ title: 'Save failed', message: err?.message || 'Failed to update budget', type: 'error' });
      return false;
    }
  };

  // Duplicate campaign
  const handleDuplicate = async (id: number) => {
    try {
      const res = await duplicateCampaign(id);
      showToast({ title: 'Campaign duplicated', message: 'Campaign copy created as PAUSED.', type: 'success' });
      await fetchData();
    } catch (err: any) {
      showToast({ title: 'Duplicate failed', message: err?.message || 'Could not duplicate campaign', type: 'error' });
    }
  };

  // Bulk actions with instant optimistic status update
  const handleBulkAction = async (ids: number[], action: string, value?: number | string) => {
    if (action === 'PAUSE' || action === 'ARCHIVE' || action === 'ENABLE') {
      const nextState: CampaignState =
        action === 'PAUSE' ? 'PAUSED' : action === 'ARCHIVE' ? 'ARCHIVED' : 'ENABLED';
      const nextDelivery =
        action === 'PAUSE' ? 'PAUSED' : action === 'ARCHIVE' ? 'ARCHIVED' : 'DELIVERING';

      setCampaigns((prev) =>
        prev.map((c) =>
          ids.includes(c.id) && c.state !== 'ARCHIVED'
            ? { ...c, state: nextState, status_label: nextState, delivery_status: nextDelivery }
            : c
        )
      );
    }

    try {
      const res = await bulkAction({ ids, action, value: value as any });
      const succeeded = res.results.filter((r) => r.ok).length;
      const failed = res.results.filter((r) => !r.ok).length;

      if (failed === 0) {
        showToast({ title: 'Bulk action complete', message: `${succeeded} campaigns updated successfully.`, type: 'success' });
      } else {
        const errorDetails = res.results.filter((r) => !r.ok).map((r) => `ID ${r.id}: ${r.error || (r as any).reason || 'Failed'}`).join(', ');
        showToast({
          title: 'Bulk action partial result',
          message: `${succeeded} updated, ${failed} failed (${errorDetails})`,
          type: 'error',
        });
      }
      await fetchData();
    } catch (err: any) {
      showToast({ title: 'Bulk action error', message: err?.message || 'Action failed', type: 'error' });
      await fetchData();
    }
  };

  return {
    account,
    accounts,
    accountLoading,
    rules,
    meta,
    campaigns,
    totals,
    totalCount,
    summaryData,
    alerts,
    loading,
    syncing,
    error,
    highlightedRowId,
    // chart metrics
    selectedChartMetrics,
    toggleChartMetric,
    // filters & pagination
    page,
    setPage,
    pageSize,
    setPageSize,
    sortField,
    setSortField,
    sortDir,
    setSortDir,
    dateRange,
    setDateRange,
    granularity,
    setGranularity,
    filters,
    setFilters,
    updateFilters,
    // actions
    refetch: fetchData,
    handleSync,
    handleUpdateStatus,
    handleUpdateBudget,
    handleDuplicate,
    handleBulkAction,
    patchCampaignInline,
  };
}

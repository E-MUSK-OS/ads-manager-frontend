import type { Meta } from '@/lib/types/recommendation';

/**
 * Client-side fallback matching backend `app/recommendations/registry.py`.
 * Ensures dropdowns in RuleForm remain populated even before an Amazon Ads
 * account is connected or while `/recommendations/meta` is loading.
 */
export const DEFAULT_RECOMMENDATION_META: Meta = {
  date_filters: {
    TODAY: 'Today',
    YESTERDAY: 'Yesterday',
    LAST_7_DAYS: 'Last 7 Days',
    THIS_WEEK: 'This Week',
    LAST_WEEK: 'Last Week',
    LAST_30_DAYS: 'Last 30 Days',
    THIS_MONTH: 'This Month',
    LAST_MONTH: 'Last Month',
    YEAR_TO_DATE: 'Year to Date',
    LIFETIME: 'Lifetime',
  },
  metrics: {
    impressions: { label: 'Impressions', unit: 'count' },
    clicks: { label: 'Clicks', unit: 'count' },
    orders: { label: 'Purchases (7d)', unit: 'count' },
    sales: { label: 'Sales (7d)', unit: 'money' },
    acos: { label: 'ACOS', unit: 'percent' },
    roas: { label: 'ROAS', unit: 'ratio' },
    spend: { label: 'Spend', unit: 'money' },
    cpc: { label: 'CPC', unit: 'money' },
    ctr: { label: 'CTR', unit: 'percent' },
    cvr: { label: 'CVR', unit: 'percent' },
    acos_vs_target: { label: 'ACOS vs Target ACOS', unit: 'percent' },
    out_of_budget_days: { label: 'Out of Budget Days', unit: 'count' },
    target_spend_share: { label: 'Target Spend Share', unit: 'percent' },
    target_sales_share: { label: 'Target Sales Share', unit: 'percent' },
    spend_change_pct: { label: 'Spend Change', unit: 'percent' },
    sales_change_pct: { label: 'Sales Change', unit: 'percent' },
    orders_change_pct: { label: 'Purchases Change', unit: 'percent' },
    acos_change_pct: { label: 'ACOS Change', unit: 'percent' },
    ctr_change_pct: { label: 'CTR Change', unit: 'percent' },
    cvr_change_pct: { label: 'CVR Change', unit: 'percent' },
    cpc_change_pct: { label: 'CPC Change', unit: 'percent' },
    entity_age_days: { label: 'Entity Age', unit: 'count' },
  },
  operators: {
    LT: { label: 'Less Than', symbol: '<' },
    LTE: { label: 'Less Than or Equal To', symbol: '<=' },
    GTE: { label: 'Greater Than or Equal To', symbol: '>=' },
    GT: { label: 'Greater Than', symbol: '>' },
    EQ: { label: 'Equal To', symbol: '==' },
  },
  affected_parameters: {
    CAMPAIGN: { label: 'Campaign', available: true },
    PLACEMENT: { label: 'Placement', available: true },
    TARGETING: { label: 'Targeting', available: true },
    SEARCH_TERM: { label: 'Search Term', available: true },
  },
  actions: {
    SEARCH_TERM: {
      ADD_AS_NEGATIVE: {
        label: 'Add as Negative Targeting',
        params: {
          match_type: {
            type: 'enum',
            options: ['NEGATIVE_EXACT', 'NEGATIVE_PHRASE'],
            default: 'NEGATIVE_EXACT',
            label: 'Match type',
          },
          level: {
            type: 'enum',
            options: ['AD_GROUP', 'CAMPAIGN'],
            default: 'AD_GROUP',
            label: 'Level',
          },
        },
      },
    },
    TARGETING: {
      INCREASE_BID: {
        label: 'Increase bid',
        params: {
          mode: { type: 'enum', options: ['percent', 'amount'], default: 'percent', label: 'Unit' },
          value: { type: 'percent', default: 10, min: 1, max: 500, label: 'Value' },
        },
      },
      DECREASE_BID: {
        label: 'Decrease bid',
        params: {
          mode: { type: 'enum', options: ['percent', 'amount'], default: 'percent', label: 'Unit' },
          value: { type: 'percent', default: 10, min: 1, max: 90, label: 'Value' },
        },
      },
      PAUSE_TARGET: {
        label: 'Pause target',
        params: {},
      },
    },
    CAMPAIGN: {
      INCREASE_BUDGET: {
        label: 'Increase daily budget',
        params: {
          mode: { type: 'enum', options: ['percent', 'amount'], default: 'percent', label: 'Unit' },
          value: { type: 'percent', default: 10, min: 1, max: 500, label: 'Value' },
        },
      },
      DECREASE_BUDGET: {
        label: 'Decrease daily budget',
        params: {
          mode: { type: 'enum', options: ['percent', 'amount'], default: 'percent', label: 'Unit' },
          value: { type: 'percent', default: 10, min: 1, max: 90, label: 'Value' },
        },
      },
      SET_BUDGET: {
        label: 'Set daily budget',
        params: {
          mode: { type: 'enum', options: ['amount'], default: 'amount', label: 'Unit' },
          value: { type: 'money', min: 100, default: 100, label: 'Daily budget' },
        },
      },
      ENABLE_CAMPAIGN: {
        label: 'Enable campaign',
        params: {},
      },
      PAUSE_CAMPAIGN: {
        label: 'Pause campaign',
        params: {},
      },
    },
  },
  templates: [],
  limits: {
    max_conditions: 6,
    max_actions: 4,
    max_rules_per_account: 50,
    name_max: 60,
    max_open_per_rule: 200,
    cooldown_days: 7,
  },
  currency: { symbol: '₹', locale: 'en-IN', code: 'INR' },
};

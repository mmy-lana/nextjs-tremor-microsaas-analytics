/**
 * Hand-computed reconciliation fixtures for the UI reconciliation run
 * (BATCH-03: KPI/chart values vs fixtures, date-range math).
 *
 * Every number in this file was derived from the RAW seed data —
 * `generateSeed(ANCHOR, 42)` returns 65 customers and 153 revenue-movement
 * events — by independent arithmetic written directly from the formula
 * contract in `plan.md` (sections "KPI Formulas" and "KPI Results, Series &
 * Bucketing"). The derivation never imports `calculations.ts`:
 *
 *   - netMrrCents  = Σ mrrCents over customers with status active|past_due
 *   - arrCents     = netMrrCents × 12
 *   - arpuCents    = Math.round(netMrrCents / max(1, paying customers))
 *   - baseline     = Σ reconstructed MRR at the end of the window's boundary
 *                    day (per-customer cumulative Σ of event deltas at ≤ t)
 *   - mrrGrowth%   = (netMrr − baseline) / baseline × 100
 *   - logoChurn%   = distinct churn logos in (start, end] /
 *                    max(1, subscribers at start + distinct new_business
 *                    logos in window) × 100
 *   - NRR%         = (cohort start MRR + Σ signed expansion/contraction/churn
 *                    deltas of cohort members in window) / cohort start MRR
 *                    × 100, cohort = accounts paying at window start
 *   - trialConv%   = trial_converted / (trial_converted + trial_canceled) × 100
 *   - LTV          = Math.round(arpu / max(0.008,
 *                    1 − (1 − min(0.99, churn/100)) ^ (30 / windowDays)))
 *
 * The previous window is the equal-length span immediately before the current
 * one (plan.md: "previous evaluates the same formulas over the equal-length
 * preceding window"), i.e. day offsets 2w−1 … w before the as-of day.
 *
 * Hand-computed headline values (anchor 2026-03-17, seed 42):
 *
 *   netMrr  $3,776,740 cents = $37,767.40    (Σ of 51 paying accounts)
 *   ARR     $45,320,880 cents = $453,208.80  (= netMrr × 12)
 *   ARPU    $74,054 cents    = round(3,776,740 / 51) = $740.54
 *   30d growth  = (3,776,740 − 3,274,718) / 3,274,718 × 100 = 15.3302%
 *   30d prev churn = 2 churned logos / 51 (subscribers at start + new logos)
 *                    × 100 = 3.9216%
 *   30d prev NRR   = (cohort start MRR + signed cohort flow) / cohort start
 *                    MRR × 100 = 95.2438%
 *
 * Anchor-independence: the seed is generated relative to its anchor day and
 * the PRNG seed is fixed (42), so every value below is identical for any
 * anchor instant — verified across two anchors months apart and pinned by a
 * test in `reconciliation.test.ts`. That is what lets the browser run compare
 * the live UI (seeded from `new Date()`) against these constants.
 */

export const ANCHOR = new Date('2026-03-17T14:22:31.482Z');
/** A second anchor months away; same numeric fixtures must hold. */
export const ALT_ANCHOR = new Date('2026-11-05T08:11:00.000Z');
export const SEED = 42;

export type PresetKey = '7d' | '30d' | '90d' | '12m' | 'all';
export const PRESET_KEYS: readonly PresetKey[] = ['7d', '30d', '90d', '12m', 'all'];

export interface HandKpiSummary {
  netMrrCents: number;
  arrCents: number;
  arpuCents: number;
  estimatedLtvCents: number;
  activeCustomersCount: number;
  /** Percent; null when the baseline MRR is 0. */
  mrrGrowthPercent: number | null;
  logoChurnRatePercent: number;
  /** Percent; null when the cohort had no start MRR. */
  netRevenueRetentionPercent: number | null;
  /** Percent; null when no trial ended in the window. */
  trialConversionRatePercent: number | null;
}

export interface HandPresetFixture {
  windowDays: number;
  current: HandKpiSummary;
  previous: HandKpiSummary | null;
}

export const PRESET_FIXTURES: Readonly<Record<PresetKey, HandPresetFixture>> = {
  '7d': {
    windowDays: 7,
    current: {
      netMrrCents: 3_776_740,
      arrCents: 45_320_880,
      arpuCents: 74_054,
      estimatedLtvCents: 9_256_750,
      activeCustomersCount: 51,
      mrrGrowthPercent: 2.0555737204344076,
      logoChurnRatePercent: 0,
      netRevenueRetentionPercent: 101.97720953232793,
      trialConversionRatePercent: null,
    },
    previous: {
      netMrrCents: 3_776_740,
      arrCents: 45_320_880,
      arpuCents: 74_054,
      estimatedLtvCents: 9_256_750,
      activeCustomersCount: 50,
      mrrGrowthPercent: 2.0555737204344076,
      logoChurnRatePercent: 0,
      netRevenueRetentionPercent: 100,
      trialConversionRatePercent: 0,
    },
  },
  '30d': {
    windowDays: 30,
    current: {
      netMrrCents: 3_776_740,
      arrCents: 45_320_880,
      arpuCents: 74_054,
      estimatedLtvCents: 9_256_750,
      activeCustomersCount: 51,
      mrrGrowthPercent: 15.33023606918214,
      logoChurnRatePercent: 0,
      netRevenueRetentionPercent: 106.44702841588192,
      trialConversionRatePercent: 0,
    },
    previous: {
      netMrrCents: 3_776_740,
      arrCents: 45_320_880,
      arpuCents: 74_054,
      estimatedLtvCents: 1_888_377,
      activeCustomersCount: 49,
      mrrGrowthPercent: 10.457445803541843,
      logoChurnRatePercent: 3.9215686274509802,
      netRevenueRetentionPercent: 95.24380253633838,
      trialConversionRatePercent: 75,
    },
  },
  '90d': {
    windowDays: 90,
    current: {
      netMrrCents: 3_776_740,
      arrCents: 45_320_880,
      arpuCents: 74_054,
      estimatedLtvCents: 2_979_431,
      activeCustomersCount: 51,
      mrrGrowthPercent: 18.368873080212733,
      logoChurnRatePercent: 7.2727272727272725,
      netRevenueRetentionPercent: 102.21675625647791,
      trialConversionRatePercent: 66.66666666666666,
    },
    previous: {
      netMrrCents: 3_776_740,
      arrCents: 45_320_880,
      arpuCents: 74_054,
      estimatedLtvCents: 2_101_363,
      activeCustomersCount: 46,
      mrrGrowthPercent: 67.80357676820141,
      logoChurnRatePercent: 10.204081632653061,
      netRevenueRetentionPercent: 101.82988246720674,
      trialConversionRatePercent: 0,
    },
  },
  '12m': {
    windowDays: 365,
    current: {
      netMrrCents: 3_776_740,
      arrCents: 45_320_880,
      arpuCents: 74_054,
      estimatedLtvCents: 4_888_533,
      activeCustomersCount: 51,
      mrrGrowthPercent: 439.364000794035,
      logoChurnRatePercent: 16.94915254237288,
      netRevenueRetentionPercent: 104.38033135253013,
      trialConversionRatePercent: 58.333333333333336,
    },
    previous: null,
  },
  all: {
    windowDays: 400,
    current: {
      netMrrCents: 3_776_740,
      arrCents: 45_320_880,
      arpuCents: 74_054,
      estimatedLtvCents: 5_353_729,
      activeCustomersCount: 51,
      mrrGrowthPercent: 534.7035493412208,
      logoChurnRatePercent: 16.94915254237288,
      netRevenueRetentionPercent: 106.84626243613874,
      trialConversionRatePercent: 58.333333333333336,
    },
    previous: null,
  },
};

/** `kpiSeries('netMrr', '7d')`: daily gross MRR, oldest first. */
export const NET_MRR_SERIES_7D: readonly number[] = [
  3_773_840, 3_773_840, 3_773_840, 3_776_740, 3_776_740, 3_776_740, 3_776_740,
];

/** Date keys of the 7d series when anchored at `ANCHOR` (2026-03-11 … 17). */
export const NET_MRR_SERIES_7D_DATES: readonly string[] = [
  '2026-03-11',
  '2026-03-12',
  '2026-03-13',
  '2026-03-14',
  '2026-03-15',
  '2026-03-16',
  '2026-03-17',
];

export interface HandCompositionRow {
  grossMrrCents: number;
  newMrrCents: number;
  expansionMrrCents: number;
  contractionMrrCents: number;
  churnedMrrCents: number;
  activeSubscribers: number;
}

/** MRR-composition daily rows for the 30d window (day buckets), oldest first. */
export const COMPOSITION_30D: readonly HandCompositionRow[] = [
  ...Array.from({ length: 12 }, () => ({
    grossMrrCents: 3_274_718, newMrrCents: 0, expansionMrrCents: 0,
    contractionMrrCents: 0, churnedMrrCents: 0, activeSubscribers: 49,
  })),
  { grossMrrCents: 3_390_729, newMrrCents: 0, expansionMrrCents: 116_011, contractionMrrCents: 0, churnedMrrCents: 0, activeSubscribers: 49 },
  { grossMrrCents: 3_700_670, newMrrCents: 288_000, expansionMrrCents: 21_941, contractionMrrCents: 0, churnedMrrCents: 0, activeSubscribers: 50 },
  ...Array.from({ length: 9 }, () => ({
    grossMrrCents: 3_700_670, newMrrCents: 0, expansionMrrCents: 0,
    contractionMrrCents: 0, churnedMrrCents: 0, activeSubscribers: 50,
  })),
  { grossMrrCents: 3_773_840, newMrrCents: 0, expansionMrrCents: 73_448, contractionMrrCents: 278, churnedMrrCents: 0, activeSubscribers: 50 },
  ...Array.from({ length: 2 }, () => ({
    grossMrrCents: 3_773_840, newMrrCents: 0, expansionMrrCents: 0,
    contractionMrrCents: 0, churnedMrrCents: 0, activeSubscribers: 50,
  })),
  { grossMrrCents: 3_776_740, newMrrCents: 2_900, expansionMrrCents: 0, contractionMrrCents: 0, churnedMrrCents: 0, activeSubscribers: 51 },
  ...Array.from({ length: 3 }, () => ({
    grossMrrCents: 3_776_740, newMrrCents: 0, expansionMrrCents: 0,
    contractionMrrCents: 0, churnedMrrCents: 0, activeSubscribers: 51,
  })),
];

/* -------------------------------------------------------------------------- */
/*                        UI string expectations                              */
/* -------------------------------------------------------------------------- */
/*
 * Replicas of the rendering contract in `src/lib/utils.ts` and
 * `src/lib/chartUtils.ts` (en-US USD, compact above $10k). They exist so the
 * browser test can assert DOM text against frozen strings; the vitest suite
 * reconciles each replica against the app's own formatter, so a divergence in
 * formatting fails the unit run rather than the browser run.
 */

const currencyFull = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const currencyWhole = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const currencyCompact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});
const percentOne = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const percentTwo = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const EM_DASH = '\u2014';

/** `$37,767.40`. */
export function fmtCurrency(cents: number): string {
  return currencyFull.format(cents / 100);
}

/** `$741`, or `$92.6K` once the magnitude passes $10k. */
export function fmtAxisCurrency(cents: number): string {
  if (Math.abs(cents) >= 1_000_000) {
    return currencyCompact.format(cents / 100);
  }
  return currencyWhole.format(cents / 100);
}

/** `106.45%`. */
export function fmtPercent2(value: number | null): string {
  return value === null ? EM_DASH : `${percentTwo.format(value)}%`;
}

/** `15.3%`. */
export function fmtPercent1(value: number | null): string {
  return value === null ? EM_DASH : `${percentOne.format(value)}%`;
}

/** `+15.3%` / `\u22123.9%` / `0.0%` — MetricBadge's rounded delta text. */
export function fmtBadge(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  const sign = rounded > 0 ? '+' : rounded < 0 ? '\u2212' : '';
  return `${sign}${Math.abs(rounded).toFixed(1)}%`;
}

/** Stat-strip trial conversion: `66.7%`, or a bare em dash when null. */
export function fmtTrialStrip(value: number | null): string {
  return value === null ? EM_DASH : `${value.toFixed(1)}%`;
}

export interface UiPresetStrings {
  /** KPI card headline values, in KPI_ORDER: netMrr, arr, nrr, logoChurn. */
  kpiValues: readonly string[];
  /** Stat strip: ARPU, Est. LTV, Active customers, Trial conversion. */
  statStrip: readonly string[];
  /** KPI card delta badges in KPI_ORDER; null renders the em-dash badge. */
  badges: readonly (string | null)[];
  /** Inspector headline with the default (netMrr) KPI selected. */
  inspectorHeadline: string;
}

function uiStrings(preset: HandPresetFixture): UiPresetStrings {
  const { current, previous } = preset;
  return {
    kpiValues: [
      fmtCurrency(current.netMrrCents),
      fmtCurrency(current.arrCents),
      fmtPercent2(current.netRevenueRetentionPercent),
      fmtPercent2(current.logoChurnRatePercent),
    ],
    statStrip: [
      fmtAxisCurrency(current.arpuCents),
      fmtAxisCurrency(current.estimatedLtvCents),
      String(current.activeCustomersCount),
      fmtTrialStrip(current.trialConversionRatePercent),
    ],
    badges: [
      previous === null ? null : fmtBadge(current.mrrGrowthPercent ?? 0),
      previous === null ? null : fmtBadge(current.mrrGrowthPercent ?? 0),
      previous === null
        ? null
        : fmtBadge(
            (current.netRevenueRetentionPercent ?? 0) -
              (previous.netRevenueRetentionPercent ?? 0),
          ),
      previous === null
        ? null
        : fmtBadge(current.logoChurnRatePercent - previous.logoChurnRatePercent),
    ],
    inspectorHeadline: fmtPercent1(current.mrrGrowthPercent),
  };
}

export const UI_PRESETS: Readonly<Record<PresetKey, UiPresetStrings>> = {
  '7d': uiStrings(PRESET_FIXTURES['7d']),
  '30d': uiStrings(PRESET_FIXTURES['30d']),
  '90d': uiStrings(PRESET_FIXTURES['90d']),
  '12m': uiStrings(PRESET_FIXTURES['12m']),
  all: uiStrings(PRESET_FIXTURES.all),
};

/** Accessible name of each date-range tab (alwaysShort SegmentedControl). */
export const DATE_TAB_LABEL: Readonly<Record<PresetKey, string>> = {
  '7d': '7D',
  '30d': '30D',
  '90d': '90D',
  '12m': '12M',
  all: 'All',
};

/**
 * Expected composition readout strings for a pinned bucket, in the inspector's
 * row order: New & returning, Expansion, Contraction, Churned, Gross MRR,
 * Subscribers.
 */
export function compositionStrings(row: HandCompositionRow): readonly string[] {
  return [
    fmtAxisCurrency(row.newMrrCents),
    fmtAxisCurrency(row.expansionMrrCents),
    fmtAxisCurrency(row.contractionMrrCents),
    fmtAxisCurrency(row.churnedMrrCents),
    fmtAxisCurrency(row.grossMrrCents),
    String(row.activeSubscribers),
  ];
}

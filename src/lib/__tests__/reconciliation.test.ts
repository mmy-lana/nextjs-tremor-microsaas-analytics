import { describe, expect, it } from 'vitest';

import type {
  DashboardFilterState,
  DashboardStateSnapshot,
  KpiSummary,
  RevenueMovementEvent,
  CustomerRecord,
} from '@/types/analytics';
import { generateSeed } from '@/lib/seed';
import {
  bucketSeries,
  computeKpis,
  dailyDerivedMetrics,
  filterCustomerIds,
  kpiSeries,
  resolveWindow,
} from '@/lib/calculations';
import { formatAxisCurrencyFromCents } from '@/lib/chartUtils';
import { formatCurrencyFromCents, formatPercent, MS_PER_DAY } from '@/lib/utils';
import {
  ALT_ANCHOR,
  ANCHOR,
  COMPOSITION_30D,
  NET_MRR_SERIES_7D,
  NET_MRR_SERIES_7D_DATES,
  PRESET_FIXTURES,
  PRESET_KEYS,
  SEED,
  UI_PRESETS,
  type HandKpiSummary,
  type PresetKey,
} from './reconciliation-fixtures';

/**
 * Numeric reconciliation of the analytics engine against hand-computed
 * fixtures (BATCH-03).
 *
 * The fixture constants were derived from the raw seed ledger with independent
 * arithmetic (see `reconciliation-fixtures.ts`); this suite pins that
 * `computeKpis`, `kpiSeries` and the daily composition rows reproduce them
 * exactly, that the date-range windows span the documented days, and that the
 * whole fixture set is anchor-independent — which is what lets the browser
 * suite compare the live UI against the same constants.
 */

function snapshot(): DashboardStateSnapshot {
  return generateSeed(ANCHOR, SEED);
}

function filters(dateRange: PresetKey): DashboardFilterState {
  return {
    dateRange,
    tier: 'all',
    channel: 'all',
    searchQuery: '',
    sortField: 'createdAt',
    sortDirection: 'desc',
  };
}

function expectSummary(actual: KpiSummary, expected: HandKpiSummary): void {
  expect(actual.netMrrCents).toBe(expected.netMrrCents);
  expect(actual.arrCents).toBe(expected.arrCents);
  expect(actual.arpuCents).toBe(expected.arpuCents);
  expect(actual.estimatedLtvCents).toBe(expected.estimatedLtvCents);
  expect(actual.activeCustomersCount).toBe(expected.activeCustomersCount);
  if (expected.mrrGrowthPercent === null) {
    expect(actual.mrrGrowthPercent).toBeNull();
  } else {
    expect(actual.mrrGrowthPercent).toBeCloseTo(expected.mrrGrowthPercent, 9);
  }
  expect(actual.logoChurnRatePercent).toBeCloseTo(expected.logoChurnRatePercent, 9);
  if (expected.netRevenueRetentionPercent === null) {
    expect(actual.netRevenueRetentionPercent).toBeNull();
  } else {
    expect(actual.netRevenueRetentionPercent).toBeCloseTo(
      expected.netRevenueRetentionPercent,
      9,
    );
  }
  if (expected.trialConversionRatePercent === null) {
    expect(actual.trialConversionRatePercent).toBeNull();
  } else {
    expect(actual.trialConversionRatePercent).toBeCloseTo(
      expected.trialConversionRatePercent,
      9,
    );
  }
}

describe('KPI values vs hand-computed fixtures', () => {
  for (const preset of PRESET_KEYS) {
    it(`reconciles the ${preset} window against the fixture table`, () => {
      const result = computeKpis(snapshot(), filters(preset), ANCHOR);
      const fixture = PRESET_FIXTURES[preset];

      expectSummary(result.current, fixture.current);
      const previous = result.previous;
      if (fixture.previous === null) {
        expect(previous).toBeNull();
      } else {
        expect(previous).not.toBeNull();
        if (previous !== null) {
          expectSummary(previous, fixture.previous);
        }
      }
    });
  }
});

describe('date-range window math', () => {
  it('spans exactly windowDays for every preset', () => {
    for (const preset of PRESET_KEYS) {
      const window = resolveWindow(snapshot(), preset, ANCHOR);
      expect(window.windowDays).toBe(PRESET_FIXTURES[preset].windowDays);
      expect(window.endDayEndMs - window.startDayEndMs).toBe(
        PRESET_FIXTURES[preset].windowDays * MS_PER_DAY,
      );
      expect(window.endExclusiveMs - 1).toBe(window.endDayEndMs);
      expect(window.effectiveAsOfDate).toBe('2026-03-17');
    }
  });

  it('omits the previous window for `all` and `12m` and keeps it for shorter presets', () => {
    expect(computeKpis(snapshot(), filters('all'), ANCHOR).previous).toBeNull();
    expect(computeKpis(snapshot(), filters('12m'), ANCHOR).previous).toBeNull();
    for (const preset of ['7d', '30d', '90d'] as const) {
      expect(computeKpis(snapshot(), filters(preset), ANCHOR).previous).not.toBeNull();
    }
  });
});

describe('previous-window boundaries (equal-length span)', () => {
  /**
   * Hand-built ledger pinned to the frozen clock. With `asOf = 2026-03-17`,
   * the 7d current window is 03-11..03-17 and the equal-length previous
   * window is 03-04..03-10. c2 churns on 03-04 (the previous window's FIRST
   * day) and c3 churns on 03-10 (its LAST day); both must count in the
   * previous window and neither in the current one.
   */
  function boundarySnapshot(): DashboardStateSnapshot {
    const base = {
      version: 1,
      billingInterval: 'monthly' as const,
      previousMrrCents: 0,
      channel: 'organic_search' as const,
      countryCode: 'US',
      seatCount: 1,
      apiCalls30d: 0,
      trialStartedAt: null,
      trialEndsAt: null,
      convertedAt: null,
    };
    const customers: CustomerRecord[] = [
      {
        ...base,
        id: 'c1',
        organizationName: 'Alpha',
        email: 'alpha@example.com',
        tier: 'starter',
        status: 'active',
        mrrCents: 50_000,
        cohortMonth: '2026-02',
        createdAt: '2026-02-20T09:00:00.000Z',
        updatedAt: '2026-02-20T09:00:00.000Z',
        canceledAt: null,
      },
      {
        ...base,
        id: 'c2',
        organizationName: 'Beta',
        email: 'beta@example.com',
        tier: 'pro',
        status: 'canceled',
        mrrCents: 0,
        previousMrrCents: 30_000,
        cohortMonth: '2026-02',
        createdAt: '2026-02-25T09:00:00.000Z',
        updatedAt: '2026-03-04T12:00:00.000Z',
        canceledAt: '2026-03-04T12:00:00.000Z',
      },
      {
        ...base,
        id: 'c3',
        organizationName: 'Gamma',
        email: 'gamma@example.com',
        tier: 'starter',
        status: 'canceled',
        mrrCents: 0,
        previousMrrCents: 10_000,
        cohortMonth: '2026-02',
        createdAt: '2026-02-20T09:00:00.000Z',
        updatedAt: '2026-03-10T09:00:00.000Z',
        canceledAt: '2026-03-10T09:00:00.000Z',
      },
    ];
    const events: RevenueMovementEvent[] = [
      {
        id: 'e1', customerId: 'c1', organizationName: 'Alpha',
        tier: 'starter', channel: 'organic_search', type: 'new_business',
        mrrBeforeCents: 0, mrrAfterCents: 50_000, deltaMrrCents: 50_000,
        previousTier: null, currentTier: 'starter',
        occurredAt: '2026-02-20T09:00:00.000Z', createdAt: '2026-02-20T09:00:00.000Z',
      },
      {
        id: 'e2', customerId: 'c2', organizationName: 'Beta',
        tier: 'pro', channel: 'organic_search', type: 'new_business',
        mrrBeforeCents: 0, mrrAfterCents: 30_000, deltaMrrCents: 30_000,
        previousTier: null, currentTier: 'pro',
        occurredAt: '2026-02-25T09:00:00.000Z', createdAt: '2026-02-25T09:00:00.000Z',
      },
      {
        id: 'e3', customerId: 'c3', organizationName: 'Gamma',
        tier: 'starter', channel: 'organic_search', type: 'new_business',
        mrrBeforeCents: 0, mrrAfterCents: 10_000, deltaMrrCents: 10_000,
        previousTier: null, currentTier: 'starter',
        occurredAt: '2026-02-20T09:00:00.000Z', createdAt: '2026-02-20T09:00:00.000Z',
      },
      {
        id: 'e4', customerId: 'c2', organizationName: 'Beta',
        tier: 'pro', channel: 'organic_search', type: 'churn',
        mrrBeforeCents: 30_000, mrrAfterCents: 0, deltaMrrCents: -30_000,
        previousTier: 'pro', currentTier: 'pro',
        occurredAt: '2026-03-04T12:00:00.000Z', createdAt: '2026-03-04T12:00:00.000Z',
      },
      {
        id: 'e5', customerId: 'c3', organizationName: 'Gamma',
        tier: 'starter', channel: 'organic_search', type: 'churn',
        mrrBeforeCents: 10_000, mrrAfterCents: 0, deltaMrrCents: -10_000,
        previousTier: 'starter', currentTier: 'starter',
        occurredAt: '2026-03-10T09:00:00.000Z', createdAt: '2026-03-10T09:00:00.000Z',
      },
    ];
    return {
      schemaVersion: 1,
      revision: 1,
      asOf: '2026-03-17T00:00:00.000Z',
      updatedAt: '2026-03-17T00:00:00.000Z',
      customers,
      events,
    };
  }

  it('counts both edge days of the previous window and none of them in the current one', () => {
    const { current, previous } = computeKpis(
      boundarySnapshot(),
      filters('7d'),
      ANCHOR,
    );

    expect(previous).not.toBeNull();
    // Previous window 03-04..03-10: c2 and c3 churn inside it, three accounts
    // pay at its start → 2 / 3 × 100. Hand-computed fixtures.
    expect(previous?.logoChurnRatePercent).toBeCloseTo((2 / 3) * 100, 9);
    // NRR: cohort start MRR 90,000 cents, churned flow −40,000 → 55.555…%.
    expect(previous?.netRevenueRetentionPercent).toBeCloseTo((50_000 / 90_000) * 100, 9);
    // Current window 03-11..03-17: no movements at all.
    expect(current.logoChurnRatePercent).toBe(0);
    expect(current.netRevenueRetentionPercent).toBe(100);
    expect(current.netMrrCents).toBe(50_000);
    expect(current.mrrGrowthPercent).toBe(0);
  });
});

describe('chart values vs hand-computed fixtures', () => {
  it('reconciles the 7d net MRR and ARR sparkline series', () => {
    const mrr = kpiSeries(snapshot(), filters('7d'), ANCHOR, 'netMrr');
    const arr = kpiSeries(snapshot(), filters('7d'), ANCHOR, 'arr');

    expect(mrr.map((point) => point.value)).toEqual([...NET_MRR_SERIES_7D]);
    expect(mrr.map((point) => point.date)).toEqual([...NET_MRR_SERIES_7D_DATES]);
    expect(arr.map((point) => point.value)).toEqual(
      NET_MRR_SERIES_7D.map((value) => value * 12),
    );
  });

  it('reconciles the 30d MRR-composition daily buckets', () => {
    const source = snapshot();
    const window = resolveWindow(source, '30d', ANCHOR);
    const customerIds = filterCustomerIds(source, filters('30d'));
    const rows = bucketSeries(dailyDerivedMetrics(source, customerIds, window), 'day');

    expect(rows).toHaveLength(COMPOSITION_30D.length);
    rows.forEach((row, index) => {
      const fixture = COMPOSITION_30D[index];
      expect(fixture).toBeDefined();
      if (fixture === undefined) {
        return;
      }
      expect(row.grossMrrCents).toBe(fixture.grossMrrCents);
      expect(row.newMrrCents).toBe(fixture.newMrrCents);
      expect(row.expansionMrrCents).toBe(fixture.expansionMrrCents);
      expect(row.contractionMrrCents).toBe(fixture.contractionMrrCents);
      expect(row.churnedMrrCents).toBe(fixture.churnedMrrCents);
      expect(row.activeSubscribers).toBe(fixture.activeSubscribers);
    });
  });
});

describe('fixture anchor-independence', () => {
  it('yields identical KPI values for any anchor day', () => {
    const alt = generateSeed(ALT_ANCHOR, SEED);
    for (const preset of PRESET_KEYS) {
      const base = computeKpis(snapshot(), filters(preset), ANCHOR);
      const shifted = computeKpis(alt, filters(preset), ALT_ANCHOR);
      expectSummary(shifted.current, PRESET_FIXTURES[preset].current);
      if (PRESET_FIXTURES[preset].previous === null) {
        expect(shifted.previous).toBeNull();
      } else {
        const previous = shifted.previous;
        expect(previous).not.toBeNull();
        if (previous !== null) {
          expectSummary(previous, PRESET_FIXTURES[preset].previous as HandKpiSummary);
        }
      }
      expect(base.current.netMrrCents).toBe(shifted.current.netMrrCents);
    }
  });
});

describe('UI string fixtures match the app formatters', () => {
  it('reconciles every rendered string with the rendering contract', () => {
    for (const preset of PRESET_KEYS) {
      const fixture = PRESET_FIXTURES[preset];
      const ui = UI_PRESETS[preset];

      expect(ui.kpiValues[0]).toBe(formatCurrencyFromCents(fixture.current.netMrrCents));
      expect(ui.kpiValues[1]).toBe(formatCurrencyFromCents(fixture.current.arrCents));
      expect(ui.kpiValues[2]).toBe(
        formatPercent(fixture.current.netRevenueRetentionPercent, 2),
      );
      expect(ui.kpiValues[3]).toBe(formatPercent(fixture.current.logoChurnRatePercent, 2));

      expect(ui.statStrip[0]).toBe(formatAxisCurrencyFromCents(fixture.current.arpuCents));
      expect(ui.statStrip[1]).toBe(
        formatAxisCurrencyFromCents(fixture.current.estimatedLtvCents),
      );
      expect(ui.statStrip[2]).toBe(String(fixture.current.activeCustomersCount));

      expect(ui.inspectorHeadline).toBe(
        formatPercent(fixture.current.mrrGrowthPercent, 1),
      );
    }
  });
});

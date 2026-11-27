import { expect, test, type Page } from '@playwright/test';

import {
  COMPOSITION_30D,
  DATE_TAB_LABEL,
  UI_PRESETS,
  compositionStrings,
  type PresetKey,
} from '../src/lib/__tests__/reconciliation-fixtures';

/**
 * UI reconciliation against hand-computed fixtures (BATCH-03).
 *
 * The dashboard seeds itself from `generateSeed(new Date(), 42)`, and the
 * fixture table is anchor-independent (pinned by `reconciliation.test.ts`),
 * so the live DOM must render exactly the frozen strings below — KPI headline
 * values, stat-strip figures, previous-window delta badges and the pinned
 * chart-bucket composition — for every date-range preset.
 */

const KPI_TESTIDS = [
  'kpi-card-netMrr',
  'kpi-card-arr',
  'kpi-card-nrr',
  'kpi-card-logoChurn',
] as const;

const STAT_LABELS = ['ARPU', 'Est. LTV', 'Active customers', 'Trial conversion'] as const;

const COMPOSITION_LABELS = [
  'New & returning',
  'Expansion',
  'Contraction',
  'Churned',
  'Gross MRR',
  'Subscribers',
] as const;

/** Clicking through 30D first exercises the default preset explicitly. */
const PRESET_ORDER: readonly PresetKey[] = ['30d', '7d', '90d', '12m', 'all'];

async function waitForDashboard(page: Page): Promise<void> {
  await page.waitForSelector('[data-testid="kpi-card-netMrr"]', { state: 'visible' });
  await expect(page.locator('[data-testid="kpi-card-netMrr"]')).toContainText(/\d/);
}

function statValue(page: Page, label: string) {
  return page
    .locator('dl > div')
    .filter({ has: page.locator('dt', { hasText: label }) })
    .locator('dd');
}

test.describe('UI reconciliation vs hand-computed fixtures', () => {
  test('KPI cards, stat strip, badges and inspector match every date-range fixture', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');
    await waitForDashboard(page);

    const inspector = page.getByTestId('chart-inspector');

    for (const preset of PRESET_ORDER) {
      await page.getByRole('tab', { name: DATE_TAB_LABEL[preset], exact: true }).click();
      const ui = UI_PRESETS[preset];

      for (const [i, testid] of KPI_TESTIDS.entries()) {
        const card = page.getByTestId(testid);
        const value = ui.kpiValues[i];
        const badge = ui.badges[i];
        if (value !== undefined) {
          await expect(card).toContainText(value);
        }
        if (badge === null) {
          // With no previous window the badge is not rendered at all — its
          // sr-only "up/down … percent" wording must be absent.
          await expect(card).not.toContainText('percent');
        } else if (badge !== undefined) {
          await expect(card).toContainText(badge);
        }
      }

      for (let i = 0; i < STAT_LABELS.length; i += 1) {
        const label = STAT_LABELS[i];
        const expected = ui.statStrip[i];
        if (label !== undefined && expected !== undefined) {
          await expect(statValue(page, label)).toHaveText(expected);
        }
      }

      await expect(inspector).toContainText(ui.inspectorHeadline);
      if (ui.badges[0] === null) {
        await expect(inspector).toContainText('No comparable previous window');
      } else {
        await expect(inspector).not.toContainText('No comparable previous window');
      }
    }
  });

  test('a pinned chart bucket matches the hand-computed composition fixture', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');
    await waitForDashboard(page);

    const inspector = page.getByTestId('chart-inspector');
    await expect(inspector).toHaveAttribute('data-selected-point', '');

    const plot = page.locator('#revenue .recharts-surface').first();
    await expect(plot).toBeVisible();
    await plot.scrollIntoViewIfNeeded();
    const box = await plot.boundingBox();
    expect(box).not.toBeNull();
    if (box === null) {
      return;
    }

    // Recharts derives the bucket from pointer movement, so move first.
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5);
    await page.mouse.down();
    await page.mouse.up();

    await expect(inspector).not.toHaveAttribute('data-selected-point', '');
    const indexText = await inspector.getAttribute('data-selected-point');
    const index = Number(indexText);
    expect(Number.isInteger(index)).toBe(true);

    const row = COMPOSITION_30D[index];
    expect(row).toBeDefined();
    if (row === undefined) {
      return;
    }

    const composition = page.getByTestId('inspector-composition');
    await expect(composition.locator('dt')).toHaveText([...COMPOSITION_LABELS]);
    await expect(composition.locator('dd')).toHaveText([...compositionStrings(row)]);
  });
});

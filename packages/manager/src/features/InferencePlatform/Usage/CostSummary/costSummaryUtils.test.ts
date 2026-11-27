import { createUsageData } from 'src/factories/inferencePlatform';

import {
  formatCost,
  formatIUs,
  formatListPrice,
  formatTableTokens,
  formatTokens,
  getModelCostRows,
  summarizeCost,
} from './costSummaryUtils';

const MODEL_A = { id: 'model-a', label: 'Model A', scale: 1_000_000 };
const MODEL_B = { id: 'model-b', label: 'Model B', scale: 500_000 };
const MODEL_C = { id: 'model-c', label: 'Model C', scale: 0 };
const BUCKETS = ['2026-11-12T00:00:00Z', '2026-11-13T00:00:00Z'];

describe('summarizeCost', () => {
  const usage = createUsageData([MODEL_A, MODEL_B], BUCKETS);

  it('sums every group per bucket when nothing is selected', () => {
    const summary = summarizeCost(usage, usage, []);

    expect(summary?.iuTotals.total).toBe((MODEL_A.scale + MODEL_B.scale) * 2);
    expect(summary?.iuSeries.total).toEqual([
      MODEL_A.scale + MODEL_B.scale,
      MODEL_A.scale + MODEL_B.scale,
    ]);
  });

  it('only counts the selected groups', () => {
    const summary = summarizeCost(usage, usage, [MODEL_B.id]);

    expect(summary?.iuTotals.total).toBe(MODEL_B.scale * 2);
    expect(summary?.tokenTotals.total).toBe(MODEL_B.scale * 2);
  });

  it('returns undefined when there is no usage', () => {
    expect(summarizeCost(undefined, undefined, [])).toBeUndefined();
  });
});

describe('cost formatters', () => {
  it('formats raw inference units, list price and tokens', () => {
    expect(formatIUs(1_183_000_000)).toBe('118,300');
    expect(formatListPrice(1_183_000_000)).toBe('≈ $1,183');
    expect(formatTokens(5_130_000_000)).toBe('5.13B');
    expect(formatTokens(960_000_000)).toBe('960M');
    expect(formatTableTokens(120_000_000)).toBe('120 M');
    expect(formatCost(12_000_000)).toBe('$12.00');
  });
});

describe('getModelCostRows', () => {
  it('lists models with tokens, highest IU usage first', () => {
    const tokens = createUsageData([MODEL_B, MODEL_A, MODEL_C], BUCKETS);
    const ius = createUsageData([MODEL_B, MODEL_A], BUCKETS);

    const rows = getModelCostRows(ius, tokens);

    expect(rows.map((row) => row.id)).toEqual([MODEL_A.id, MODEL_B.id]);
    expect(rows[0].ius.total).toBe(MODEL_A.scale * 2);
    expect(rows[0].tokens.total).toBe(MODEL_A.scale * 2);
  });
});

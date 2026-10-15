import { normalizeAllOptionSelection } from './CloudPulseAllOptionUtils';

describe('normalizeAllOptionSelection', () => {
  const ALL_ID = 'all_models';
  const a = { id: 'a', label: 'A' };
  const b = { id: 'b', label: 'B' };
  const all = { id: ALL_ID, label: 'All' };

  it('returns empty and single selections unchanged without scanning', () => {
    expect(
      normalizeAllOptionSelection({
        allOptionId: ALL_ID,
        previous: undefined,
        value: [],
      })
    ).toEqual([]);
    expect(
      normalizeAllOptionSelection({
        allOptionId: ALL_ID,
        previous: [a],
        value: [a],
      })
    ).toEqual([a]);
    expect(
      normalizeAllOptionSelection({
        allOptionId: ALL_ID,
        previous: undefined,
        value: [all],
      })
    ).toEqual([all]);
  });

  it('returns individuals unchanged when All is absent', () => {
    expect(
      normalizeAllOptionSelection({
        allOptionId: ALL_ID,
        previous: [a],
        value: [a, b],
      })
    ).toEqual([a, b]);
  });

  it('resolves All-only when All is newly added', () => {
    expect(
      normalizeAllOptionSelection({
        allOptionId: ALL_ID,
        previous: [a],
        value: [a, all],
      })
    ).toEqual([all]);
  });

  it('resolves individuals-only when an individual is added to All', () => {
    expect(
      normalizeAllOptionSelection({
        allOptionId: ALL_ID,
        previous: [all],
        value: [all, a],
      })
    ).toEqual([a]);
    expect(
      normalizeAllOptionSelection({
        allOptionId: ALL_ID,
        previous: [all],
        value: [all, a, b],
      })
    ).toEqual([a, b]);
  });

  it('handles undefined previous as newly added All', () => {
    expect(
      normalizeAllOptionSelection({
        allOptionId: ALL_ID,
        previous: undefined,
        value: [a, all],
      })
    ).toEqual([all]);
  });

  it('compares ids as strings across string/number mixes', () => {
    const numericAll = { id: 0, label: 'All' };
    const numericA = { id: 1, label: 'A' };
    expect(
      normalizeAllOptionSelection({
        allOptionId: '0',
        previous: [numericA],
        value: [numericA, numericAll],
      })
    ).toEqual([numericAll]);
  });
});

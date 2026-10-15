/**
 * Shared helper enforcing strict mutual exclusion between a pinned "All"
 * option (e.g. All Models, All API Keys) and individual options.
 *
 * The result is either All-only, individuals-only, or unchanged/empty.
 * Mixed selections (unreachable via disabled options) resolve in favor of
 * the newly added option.
 */
export const normalizeAllOptionSelection = <T extends { id: number | string }>({
  allOptionId,
  previous,
  value,
}: {
  allOptionId: number | string;
  previous: T | T[] | undefined;
  value: T[];
}): T[] => {
  if (value.length <= 1) {
    return value;
  }

  const containsAll = (options: T[]) =>
    options.some(({ id }) => String(id) === String(allOptionId));

  if (!containsAll(value)) {
    return value;
  }

  const previouslyHadAll =
    Array.isArray(previous) &&
    previous.some(({ id }) => String(id) === String(allOptionId));

  if (!previouslyHadAll) {
    return value.filter(({ id }) => String(id) === String(allOptionId));
  }

  return value.filter(({ id }) => String(id) !== String(allOptionId));
};

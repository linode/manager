const priceFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 3,
  minimumFractionDigits: 2,
});

/**
 * Formats a per-million-token price: always two decimals, expanding to three
 * only when the third decimal is non-zero (e.g. $3.30, $0.335).
 */
export const formatTokenPrice = (price: number) =>
  `$${priceFormatter.format(price)}`;

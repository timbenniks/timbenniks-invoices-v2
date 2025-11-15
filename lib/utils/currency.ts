/**
 * Currency formatting utilities
 */

export function formatCurrency(
  amount: number,
  currency?: string | null
): string {
  const currencyCode = currency || "EUR";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode,
  }).format(amount);
}


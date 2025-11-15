import type { InvoiceListAggregates } from "@/lib/db/invoices";
import { formatCurrency } from "@/lib/utils/currency";

interface InvoiceStatsBarProps {
  aggregates: InvoiceListAggregates;
  defaultCurrency?: string;
}

export default function InvoiceStatsBar({
  aggregates,
  defaultCurrency = "EUR",
}: InvoiceStatsBarProps) {
  return (
    <div className="bg-white shadow-sm rounded-lg overflow-hidden p-6 mb-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Invoices */}
        <div className="border-r border-gray-200 pr-4 last:border-r-0">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
            Total Invoices
          </div>
          <div className="font-numeric tabular-nums text-2xl font-bold text-gray-900 demo-blur">
            {aggregates.totalCount}
          </div>
        </div>

        {/* Total Amount */}
        <div className="border-r border-gray-200 pr-4 last:border-r-0">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
            Total Amount
          </div>
          <div className="font-numeric tabular-nums text-2xl font-bold text-gray-900 demo-blur">
            {formatCurrency(aggregates.totalAmount, defaultCurrency)}
          </div>
        </div>

        {/* Total Paid */}
        <div className="border-r border-gray-200 pr-4 last:border-r-0">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
            Total Paid
          </div>
          <div className="font-numeric tabular-nums text-2xl font-bold text-green-600 demo-blur">
            {formatCurrency(aggregates.totalPaidAmount, defaultCurrency)}
          </div>
        </div>

        {/* Total Outstanding */}
        <div className="border-r border-gray-200 pr-4 last:border-r-0">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
            Total Outstanding
          </div>
          <div className="font-numeric tabular-nums text-2xl font-bold text-red-600 demo-blur">
            {formatCurrency(aggregates.totalOutstandingAmount, defaultCurrency)}
          </div>
        </div>

        {/* Average Invoice Value */}
        <div>
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
            Average Value
          </div>
          <div className="font-numeric tabular-nums text-2xl font-bold text-gray-900 demo-blur">
            {aggregates.averageInvoiceValue !== null
              ? formatCurrency(aggregates.averageInvoiceValue, defaultCurrency)
              : "—"}
          </div>
        </div>
      </div>
    </div>
  );
}


import { redirect } from "next/navigation";
import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  getFilteredInvoices,
  getInvoiceListAggregates,
  getInvoiceFacetCounts,
} from "@/lib/db/invoices";
import { parseInvoiceListFilter } from "@/lib/utils/filters";
import InvoicesPageClient from "@/components/invoices/invoices-page-client";
import InvoiceFilters from "@/components/invoices/invoice-filters";
import InvoiceStatsBar from "@/components/invoices/invoice-stats-bar";
import { InvoiceArchivedToggle } from "@/components/invoices/invoice-archived-toggle";
import { InvoiceExportButton } from "@/components/invoices/invoice-export-button";

interface InvoicesPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function InvoicesPage({ searchParams }: InvoicesPageProps) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Await searchParams (Next.js 15+)
  const resolvedSearchParams = await searchParams;

  // Parse filters from URL search params
  const filter = parseInvoiceListFilter(resolvedSearchParams);

  // Fetch filtered invoices, aggregates, and facet counts
  const [invoices, aggregates, facetCounts] = await Promise.all([
    getFilteredInvoices(filter, supabase),
    getInvoiceListAggregates(filter, supabase),
    getInvoiceFacetCounts(filter, supabase),
  ]);

  // Determine default currency (most common or EUR)
  const defaultCurrency =
    facetCounts.currencies.length > 0
      ? facetCounts.currencies[0].currency
      : "EUR";

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="font-heading text-2xl font-bold tracking-tight text-gray-900">Invoices</h2>
          <p className="mt-1 text-sm text-gray-500">
            Manage and view all your invoices
          </p>
        </div>
        <div className="flex items-center gap-3">
          <InvoiceExportButton />
          <Link
            href="/invoices/new"
            className="inline-flex items-center justify-center font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors text-white bg-indigo-600 hover:bg-indigo-700 focus:ring-indigo-500 border-transparent px-4 py-2 text-sm"
          >
            <svg
              className="mr-2 h-4 w-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
            Create Invoice
          </Link>
        </div>
      </div>

      {/* Sidebar + Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar Filters */}
        <div className="lg:col-span-1">
          <InvoiceFilters currentFilter={filter} facetCounts={facetCounts} />
        </div>

        {/* Main Content */}
        <div className="lg:col-span-3 space-y-6">
          {/* Archived Toggle */}
          <div className="flex items-center justify-between">
            <InvoiceArchivedToggle archivedMode={filter.archivedMode} />
          </div>

          {/* Stats Bar */}
          <InvoiceStatsBar
            aggregates={aggregates}
            defaultCurrency={defaultCurrency}
          />

          {/* Invoices Table */}
      {invoices.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <p className="text-gray-500 text-lg">
                No invoices found matching your filters.
          </p>
        </div>
      ) : (
        <InvoicesPageClient invoices={invoices} />
      )}
        </div>
      </div>
    </div>
  );
}

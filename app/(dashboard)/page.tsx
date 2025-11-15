import { redirect } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  getRevenueByYear,
  getInvoiceCounts,
  getMonthlyRevenue,
  getTopCustomers,
  getAverageInvoiceValue,
  getPaidRevenueByDatePaid,
  getMonthlyPaidRevenue,
  getAvailableYears,
  type PaidRevenueFilter,
} from "@/lib/db/dashboard";
import { formatCurrency } from "@/lib/utils/currency";
import MonthlyRevenueChart from "@/components/dashboard/monthly-revenue-chart";
import StatusPieChart from "@/components/dashboard/status-pie-chart";
import TopCustomersChart from "@/components/dashboard/top-customers-chart";
import AverageInvoiceChart from "@/components/dashboard/average-invoice-chart";
import DashboardFilters from "@/components/dashboard/dashboard-filters";

interface PageProps {
  searchParams: Promise<{ year?: string; quarter?: string }>;
}

export default async function Home({ searchParams }: PageProps) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const params = await searchParams;
  const filterYear = params.year ? parseInt(params.year) : undefined;
  const filterQuarter = params.quarter || undefined;

  const filter: PaidRevenueFilter | undefined =
    filterYear || filterQuarter
      ? {
          year: filterYear,
          quarter: filterQuarter,
        }
      : undefined;

  // Fetch analytics data
  const [
    revenueByYear,
    invoiceCounts,
    monthlyRevenue,
    topCustomers,
    averageInvoiceValue,
    paidRevenueData,
    availableYears,
  ] = await Promise.all([
    getRevenueByYear(filter),
    getInvoiceCounts(filter),
    filter ? getMonthlyPaidRevenue(filter) : getMonthlyRevenue(),
    getTopCustomers(5, filter),
    getAverageInvoiceValue(filter),
    getPaidRevenueByDatePaid(filter),
    getAvailableYears(),
  ]);

  // Calculate total revenue
  const totalRevenue = filter
    ? paidRevenueData.totalPaid // When filtering, only show paid revenue
    : revenueByYear.reduce((sum, year) => sum + year.total, 0);
  const totalPaid = filter
    ? paidRevenueData.totalPaid
    : revenueByYear.reduce((sum, year) => sum + year.paid, 0);
  const totalUnpaid = filter
    ? 0 // When filtering by payment date, there's no unpaid revenue
    : revenueByYear.reduce((sum, year) => sum + year.unpaid, 0);

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-heading text-3xl font-bold tracking-tight text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">
          Overview of your invoice data and analytics
        </p>
      </div>

      {/* Quick Actions */}
      <div className="bg-white shadow-sm rounded-lg overflow-hidden mb-8">
        <div className="px-6 py-5 border-b border-gray-200">
          <h2 className="font-heading text-lg font-medium text-gray-900">Quick Actions</h2>
        </div>
        <div className="px-6 py-5">
          <div className="flex flex-wrap gap-4">
            <Link
              href="/invoices/new"
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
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
            <Link
              href="/invoices"
              className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              View All Invoices
            </Link>
            <Link
              href="/customers/new"
              className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Add Customer
            </Link>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-8">
        <Suspense
          fallback={
            <div className="bg-white shadow-sm rounded-lg p-6">
              Loading filters...
            </div>
          }
        >
          <DashboardFilters availableYears={availableYears} />
        </Suspense>
      </div>

      {/* Filtered Paid Revenue Summary (shown when filters are active) */}
      {filter && (
        <div className="mb-8 bg-indigo-50 border border-indigo-200 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-indigo-900">
                Paid Revenue (Tax Reporting)
              </h3>
              <p className="mt-1 text-sm text-indigo-700">
                {filter.year && filter.quarter
                  ? `Q${filter.quarter.replace("Q", "")} ${filter.year}`
                  : filter.year
                  ? `Year ${filter.year}`
                  : "All Time"}
              </p>
            </div>
            <div className="text-right demo-blur">
              <div className="text-3xl font-bold text-indigo-900">
                {formatCurrency(paidRevenueData.totalPaid, "EUR")}
              </div>
              <div className="text-sm text-indigo-600 mt-1">
                {paidRevenueData.invoiceCount} invoice
                {paidRevenueData.invoiceCount !== 1 ? "s" : ""}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        {/* Total Revenue */}
        <div className="bg-white overflow-hidden shadow-sm rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg
                  className="h-6 w-6 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Revenue
                  </dt>
                  <dd className="font-numeric tabular-nums text-lg font-semibold text-gray-900 demo-blur">
                    {formatCurrency(totalRevenue, "EUR")}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        {/* Paid Revenue */}
        <div className="bg-white overflow-hidden shadow-sm rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg
                  className="h-6 w-6 text-green-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Paid Revenue
                  </dt>
                  <dd className="font-numeric tabular-nums text-lg font-semibold text-green-600 demo-blur">
                    {formatCurrency(totalPaid, "EUR")}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        {/* Unpaid Revenue */}
        <div className="bg-white overflow-hidden shadow-sm rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg
                  className="h-6 w-6 text-yellow-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Unpaid Revenue
                  </dt>
                  <dd className="font-numeric tabular-nums text-lg font-semibold text-yellow-600 demo-blur">
                    {formatCurrency(totalUnpaid, "EUR")}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        {/* Total Invoices */}
        <div className="bg-white overflow-hidden shadow-sm rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg
                  className="h-6 w-6 text-blue-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Invoices
                  </dt>
                  <dd className="font-numeric tabular-nums text-lg font-semibold text-gray-900">
                    {invoiceCounts.total}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 mb-8">
        {/* Monthly Revenue Trend */}
        <div className="bg-white shadow-sm rounded-lg overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-200">
            <h2 className="font-heading text-lg font-medium text-gray-900">
              {filter ? "Monthly Paid Revenue Trend" : "Monthly Revenue Trend"}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {filter
                ? "Based on payment date (for tax reporting)"
                : "Last 12 months"}
            </p>
          </div>
          <div className="px-6 py-5 demo-blur">
            <MonthlyRevenueChart data={monthlyRevenue} />
          </div>
        </div>

        {/* Invoice Status Distribution */}
        <div className="bg-white shadow-sm rounded-lg overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-200">
            <h2 className="font-heading text-lg font-medium text-gray-900">
              Invoice Status Distribution
            </h2>
            <p className="mt-1 text-sm text-gray-500">Breakdown by status</p>
          </div>
          <div className="px-6 py-5 demo-blur">
            <StatusPieChart data={invoiceCounts} />
          </div>
        </div>

        {/* Top Customers */}
        <div className="bg-white shadow-sm rounded-lg overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-200">
            <h2 className="font-heading text-lg font-medium text-gray-900">Top Customers</h2>
            <p className="mt-1 text-sm text-gray-500">By total revenue</p>
          </div>
          <div className="px-6 py-5 demo-blur">
            <TopCustomersChart data={topCustomers} />
          </div>
        </div>

        {/* Average Invoice Value */}
        <div className="bg-white shadow-sm rounded-lg overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-200">
            <h2 className="font-heading text-lg font-medium text-gray-900">
              Average Invoice Value
            </h2>
            <p className="mt-1 text-sm text-gray-500">Trend over years</p>
          </div>
          <div className="px-6 py-5 demo-blur">
            <AverageInvoiceChart data={averageInvoiceValue} />
          </div>
        </div>
      </div>

      {/* Revenue by Year - Simple View */}
      <div className="mb-8">
        <div className="bg-white shadow-sm rounded-lg overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-200">
            <h2 className="font-heading text-lg font-medium text-gray-900">
              Revenue by Year
            </h2>
            <p className="mt-1 text-sm text-gray-500">Annual breakdown</p>
          </div>
          <div className="px-6 py-5">
            {revenueByYear.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-8">
                No revenue data available
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {revenueByYear.map((yearData) => {
                  const paidPercentage =
                    yearData.total > 0
                      ? (yearData.paid / yearData.total) * 100
                      : 0;
                  return (
                    <div
                      key={yearData.year}
                      className="p-4 border border-gray-200 rounded-lg"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-gray-900">
                          {yearData.year}
                        </span>
                        <span className="text-sm font-semibold text-gray-900 demo-blur">
                          {formatCurrency(yearData.total, "EUR")}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2.5 mb-2">
                        <div
                          className="bg-indigo-600 h-2.5 rounded-full"
                          style={{ width: `${paidPercentage}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-gray-500 demo-blur">
                        <span>
                          Paid: {formatCurrency(yearData.paid, "EUR")}
                        </span>
                        <span>
                          Unpaid: {formatCurrency(yearData.unpaid, "EUR")}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

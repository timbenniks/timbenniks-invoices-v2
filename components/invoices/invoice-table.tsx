"use client";

import Link from "next/link";
import type { InvoiceWithRelations } from "@/lib/db/invoices";
import type { InvoiceStatus } from "@/lib/types/database";

interface InvoiceTableProps {
  invoices: InvoiceWithRelations[];
}

function getStatusColor(status: string): string {
  switch (status as InvoiceStatus) {
    case "paid":
      return "bg-green-100 text-green-800";
    case "unpaid":
      return "bg-yellow-100 text-yellow-800";
    case "overdue":
      return "bg-red-100 text-red-800";
    case "sent":
      return "bg-blue-100 text-blue-800";
    case "draft":
      return "bg-gray-100 text-gray-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatCurrency(amount: number, currency: string | null): string {
  const currencyCode = currency || "EUR";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode,
  }).format(amount);
}

export default function InvoiceTable({
  invoices,
}: InvoiceTableProps) {
  // All filtering is done server-side, just display the invoices
  if (invoices.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-12 text-center">
        <p className="text-gray-500 text-lg">
          No invoices found matching your filters.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white shadow-sm rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Invoice Number
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Customer
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Issue Date
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Total
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {invoices.map((invoice) => {
              const archived = !invoice.is_active;
              return (
                <tr
                  key={invoice.id}
                  id={`invoice-${invoice.id}`}
                  className={[
                    "transition-colors",
                    archived
                      ? "bg-slate-50/70 hover:bg-slate-100/70"
                      : "hover:bg-gray-50",
                  ].join(" ")}
                >
                  <td
                    className={[
                      "px-6 py-4 whitespace-nowrap text-sm font-medium",
                      archived ? "text-slate-400" : "",
                    ].join(" ")}
                  >
                    <Link
                      href={`/invoices/${invoice.id}`}
                      className={[
                        "block demo-blur",
                        archived
                          ? "text-slate-500 hover:text-slate-600"
                          : "text-indigo-600 hover:text-indigo-900",
                      ].join(" ")}
                    >
                      {invoice.invoice_number}
                    </Link>
                  </td>
                  <td
                    className={[
                      "px-6 py-4 whitespace-nowrap text-sm",
                      archived ? "text-slate-400" : "text-gray-500",
                    ].join(" ")}
                  >
                    <Link
                      href={`/invoices/${invoice.id}`}
                      className={[
                        "block demo-blur",
                        archived
                          ? "hover:text-slate-500"
                          : "hover:text-gray-700",
                      ].join(" ")}
                    >
                      {invoice.customer?.name || "—"}
                    </Link>
                  </td>
                  <td
                    className={[
                      "px-6 py-4 whitespace-nowrap text-sm",
                      archived ? "text-slate-400" : "text-gray-500",
                    ].join(" ")}
                  >
                    <Link
                      href={`/invoices/${invoice.id}`}
                      className={[
                        "block",
                        archived
                          ? "hover:text-slate-500"
                          : "hover:text-gray-700",
                      ].join(" ")}
                    >
                      {formatDate(invoice.issue_date)}
                    </Link>
                  </td>
                  <td
                    className={[
                      "px-6 py-4 whitespace-nowrap text-sm text-right",
                      archived ? "text-slate-400" : "text-gray-900",
                    ].join(" ")}
                  >
                    <Link
                      href={`/invoices/${invoice.id}`}
                      className={[
                        "block demo-blur",
                        archived
                          ? "hover:text-slate-500"
                          : "hover:text-gray-700",
                      ].join(" ")}
                    >
                      {formatCurrency(Number(invoice.order_total), invoice.currency)}
                    </Link>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Link
                      href={`/invoices/${invoice.id}`}
                      className="block"
                    >
                      <div className="flex items-center gap-2 flex-wrap">
                        {invoice.document_type === "credit_note" && (
                          <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded-full bg-purple-100 text-purple-800">
                            Credit Note
                          </span>
                        )}
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(invoice.status)}`}
                        >
                          {invoice.status}
                        </span>
                        {archived && (
                          <span className="inline-flex items-center rounded-full border border-slate-300 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                            Archived
                          </span>
                        )}
                        {invoice.locked_at && (
                          <span className="inline-flex items-center rounded-full border border-green-300 bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                            <svg
                              className="mr-1 h-3 w-3"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                              />
                            </svg>
                            Locked
                          </span>
                        )}
                      </div>
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}


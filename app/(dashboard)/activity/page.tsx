import { redirect } from "next/navigation";
import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getActivityStats, getRecentActivity } from "@/lib/db/activity";
import { formatDate } from "@/lib/utils/date";
import type { ActivityLog } from "@/lib/types/database";

function formatActivityTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  // Today
  if (diffDays === 0) {
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    return `${diffHours}h ago`;
  }

  // Yesterday
  if (diffDays === 1) {
    return `Yesterday ${date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    })}`;
  }

  // This week
  if (diffDays < 7) {
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  // Older
  return formatDate(dateString);
}

function getActionColor(action: string): string {
  switch (action) {
    case "created":
      return "bg-green-100 text-green-800 border-green-200";
    case "updated":
      return "bg-blue-100 text-blue-800 border-blue-200";
    case "deleted":
      return "bg-red-100 text-red-800 border-red-200";
    case "paid":
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    case "status_changed":
      return "bg-purple-100 text-purple-800 border-purple-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
}

function getEntityTypeColor(entityType: string): string {
  switch (entityType) {
    case "invoice":
      return "bg-indigo-50 text-indigo-700 border-indigo-200";
    case "customer":
      return "bg-amber-50 text-amber-700 border-amber-200";
    default:
      return "bg-gray-50 text-gray-700 border-gray-200";
  }
}

export default async function ActivityPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch activity data
  const [stats, recentActivity] = await Promise.all([
    getActivityStats(30),
    getRecentActivity(50),
  ]);

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-heading text-3xl font-bold tracking-tight text-gray-900">
          Activity Log
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Recent changes to invoices and customers
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5 mb-8">
        {/* Total Events */}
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
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Events
                  </dt>
                  <dd className="font-numeric tabular-nums text-lg font-semibold text-gray-900">
                    {stats.totalEvents}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        {/* Invoices Created */}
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
                    d="M12 4v16m8-8H4"
                  />
                </svg>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Invoices Created
                  </dt>
                  <dd className="font-numeric tabular-nums text-lg font-semibold text-green-600">
                    {stats.invoicesCreated}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        {/* Invoices Updated */}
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
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Invoices Updated
                  </dt>
                  <dd className="font-numeric tabular-nums text-lg font-semibold text-blue-600">
                    {stats.invoicesUpdated}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        {/* Invoices Paid */}
        <div className="bg-white overflow-hidden shadow-sm rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg
                  className="h-6 w-6 text-emerald-400"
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
                    Invoices Paid
                  </dt>
                  <dd className="font-numeric tabular-nums text-lg font-semibold text-emerald-600">
                    {stats.invoicesPaid}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        {/* Customers Created */}
        <div className="bg-white overflow-hidden shadow-sm rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg
                  className="h-6 w-6 text-amber-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Customers Created
                  </dt>
                  <dd className="font-numeric tabular-nums text-lg font-semibold text-amber-600">
                    {stats.customersCreated}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Activity Timeline */}
      <div className="bg-white shadow-sm rounded-lg overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-200">
          <h2 className="font-heading text-lg font-medium text-gray-900">
            Recent Activity
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Last 50 events (last 30 days)
          </p>
        </div>
        <div className="px-6 py-5">
          {recentActivity.length === 0 ? (
            <div className="text-center py-12">
              <svg
                className="mx-auto h-12 w-12 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900">
                No activity yet
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Activity will appear here as you create and update invoices and
                customers.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {recentActivity.map((activity) => {
                const metadata = activity.metadata as
                  | Record<string, unknown>
                  | null;
                const customerName =
                  typeof metadata?.customer_name === "string"
                    ? metadata.customer_name
                    : null;
                const versionNumber =
                  typeof metadata?.version_number === "number"
                    ? metadata.version_number
                    : null;

                // Build invoice link if it's an invoice activity
                const isInvoice = activity.entity_type === "invoice";
                const invoiceLink = isInvoice
                  ? versionNumber
                    ? `/invoices/${activity.entity_id}?version=${versionNumber}`
                    : `/invoices/${activity.entity_id}`
                  : null;

                return (
                  <li key={activity.id} className="flex items-start gap-3">
                    <div className="mt-1 h-2 w-2 rounded-full bg-indigo-500 flex-shrink-0" />
                    <div className="flex-1 space-y-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        {isInvoice && invoiceLink ? (
                          <Link
                            href={invoiceLink}
                            className="text-sm font-medium text-indigo-600 hover:text-indigo-900 hover:underline"
                          >
                            {activity.message}
                          </Link>
                        ) : (
                          <p className="text-sm font-medium text-gray-900">
                            {activity.message}
                          </p>
                        )}
                        <span className="text-xs text-gray-400 whitespace-nowrap">
                          {formatActivityTime(activity.created_at)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${getEntityTypeColor(
                            activity.entity_type
                          )}`}
                        >
                          {activity.entity_type === "invoice"
                            ? "Invoice"
                            : "Customer"}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${getActionColor(
                            activity.action
                          )}`}
                        >
                          {activity.action.replace("_", " ")}
                        </span>
                        {customerName && activity.entity_type === "invoice" && (
                          <span className="text-xs text-gray-500">
                            Customer: {customerName}
                          </span>
                        )}
                        {typeof metadata?.status_from === "string" &&
                          typeof metadata?.status_to === "string" && (
                            <span className="text-xs text-gray-500">
                              {metadata.status_from} → {metadata.status_to}
                            </span>
                          )}
                        {versionNumber && (
                          <span className="text-xs text-gray-500">
                            v{versionNumber}
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}


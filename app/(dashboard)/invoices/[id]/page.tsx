import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getInvoiceById } from "@/lib/db/invoices";
import { getOrCreateCurrentUserProfile } from "@/lib/db/profiles";
import { getProfileCompleteness } from "@/lib/utils/profile";
import type { InvoiceStatus } from "@/lib/types/database";
import { PDFGenerator } from "@/components/invoices/pdf-generator";
import { InvoiceActionsMenu } from "@/components/invoices/invoice-actions-menu";
import { isInvoiceLocked } from "@/lib/utils/invoiceLocking";
import {
  getInvoiceVersions,
  getInvoiceVersionByNumber,
  getLatestVersionNumber,
  type InvoiceVersionSnapshot,
} from "@/lib/db/invoiceVersions";
import { InvoiceVersionSidebar } from "@/components/invoices/invoice-version-sidebar";
import { InvoiceSharePanel } from "@/components/invoices/invoice-share-panel";
import { listInvoiceShareLinksForInvoice } from "@/lib/db/invoiceShareLinks";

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

function formatDate(dateString: string | null): string {
  if (!dateString) return "N/A";
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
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

function formatAddress(customer: {
  street1: string | null;
  street2: string | null;
  city: string | null;
  state: string | null;
  zipcode: string | null;
  country: string | null;
}): string {
  const parts = [
    customer.street1,
    customer.street2,
    customer.city,
    customer.state,
    customer.zipcode,
    customer.country,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : "N/A";
}

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ version?: string }>;
}

export default async function InvoiceDetailPage({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const { version: versionParam } = await searchParams;
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  let invoice;
  try {
    invoice = await getInvoiceById(id);
  } catch (error) {
    // Invoice not found or user doesn't have access (RLS)
    notFound();
  }

  // Get versions and determine current version number
  const versions = await getInvoiceVersions(id).catch(() => []);
  const currentVersionNumber = await getLatestVersionNumber(id).catch(() => 0);
  const selectedVersionNumber = versionParam
    ? parseInt(versionParam, 10)
    : undefined;

  // If viewing a specific version, get its snapshot
  let versionSnapshot: InvoiceVersionSnapshot | null = null;
  let isViewingOldVersion = false;

  if (selectedVersionNumber && selectedVersionNumber < currentVersionNumber) {
    const version = await getInvoiceVersionByNumber(id, selectedVersionNumber);
    if (version) {
      versionSnapshot = version.snapshot as unknown as InvoiceVersionSnapshot;
      isViewingOldVersion = true;
    }
  }

  // Use snapshot data if viewing old version, otherwise use live invoice
  const displayInvoice = versionSnapshot
    ? {
        ...invoice,
        ...versionSnapshot.invoice,
        customer: versionSnapshot.customer,
        items: versionSnapshot.items,
      }
    : invoice;

  // Get user profile
  const profile = await getOrCreateCurrentUserProfile(supabase);
  const completeness = getProfileCompleteness(profile);

  // Get share links for this invoice
  const shareLinks = await listInvoiceShareLinksForInvoice(id).catch(() => []);

  // Get base URL
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      {/* Main Content */}
      <div className="flex-1">
        {/* Locked Banner */}
        {invoice.locked_at && (
          <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3">
            <div className="flex items-start">
              <svg
                className="h-5 w-5 text-emerald-600 mt-0.5 mr-3 flex-shrink-0"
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
              <div className="flex-1">
                <p className="text-sm text-emerald-800">
                  This invoice is <strong>locked</strong> and cannot be changed.
                  {invoice.is_active && (
                    <> To correct amounts, create a credit note.</>
                  )}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Archived Banner */}
        {!invoice.is_active && (
          <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="flex items-start">
              <svg
                className="h-5 w-5 text-slate-600 mt-0.5 mr-3 flex-shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
                />
              </svg>
              <div className="flex-1">
                <p className="text-sm text-slate-700">
                  This invoice is <strong>archived</strong>. You can restore it if needed, but it is hidden from normal lists.
                  {invoice.locked_at && (
                    <> This invoice is also <strong>locked</strong> (fiscally immutable).</>
                  )}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Version Banner */}
        {isViewingOldVersion && selectedVersionNumber && (
          <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-start">
                <svg
                  className="h-5 w-5 text-amber-600 mt-0.5 mr-3 flex-shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
                <div className="flex-1">
                  <p className="text-sm text-amber-800">
                    You are viewing <strong>version v{selectedVersionNumber}</strong> of this invoice.
                    {currentVersionNumber > 0 && (
                      <>
                        {" "}The latest version is <strong>v{currentVersionNumber}</strong>.
                      </>
                    )}
                  </p>
                </div>
              </div>
              <Link
                href={`/invoices/${id}`}
                className="ml-4 text-sm font-medium text-amber-800 hover:text-amber-900 underline whitespace-nowrap"
              >
                Go to latest version →
              </Link>
            </div>
          </div>
        )}

        {/* Profile Incomplete Warning */}
        {!completeness.isComplete && (
        <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-start">
            <svg
              className="h-5 w-5 text-yellow-600 mt-0.5 mr-3 flex-shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <div className="flex-1">
              <h3 className="text-sm font-medium text-yellow-800">
                Your profile is incomplete
              </h3>
              <p className="mt-1 text-sm text-yellow-700">
                Update your seller details so invoices contain all required legal
                information. Missing: {completeness.missingFields.join(', ')}
              </p>
              <div className="mt-3">
                <Link
                  href="/settings/profile"
                  className="text-sm font-medium text-yellow-800 hover:text-yellow-900 underline"
                >
                  Update Profile →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header with back button */}
      <div className="mb-6">
        <Link
          href="/invoices"
          className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 mb-4"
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
              d="M15 19l-7-7 7-7"
            />
          </svg>
          Back to Invoices
        </Link>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-3 flex-wrap mb-2">
              <h1 className="text-3xl font-bold text-gray-900">
                {displayInvoice.document_type === "credit_note"
                  ? "Credit Note"
                  : "Invoice"}{" "}
                <span className="demo-blur">{displayInvoice.invoice_number}</span>
              </h1>
              {/* Status Badge - Prominent */}
              <span
                className={`inline-flex px-3 py-1.5 text-sm font-semibold rounded-full ${getStatusColor(
                  displayInvoice.status
                )}`}
              >
                {displayInvoice.status}
              </span>
              {/* Document Type Badge */}
              {displayInvoice.document_type === "credit_note" && (
                <span className="inline-flex px-3 py-1.5 text-sm font-semibold rounded-full bg-purple-100 text-purple-800">
                  Credit Note
                </span>
              )}
              {/* Lock Badge */}
              {displayInvoice.locked_at && (
                <span className="inline-flex items-center px-3 py-1.5 text-sm font-semibold rounded-full bg-emerald-100 text-emerald-800">
                  <svg
                    className="mr-1.5 h-4 w-4"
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
              {/* Archived Badge */}
              {!displayInvoice.is_active && (
                <span className="inline-flex px-3 py-1.5 text-sm font-semibold rounded-full bg-gray-100 text-gray-800">
                  Archived
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500">
              {displayInvoice.document_type === "credit_note" &&
              displayInvoice.original_invoice_id ? (
                <>
                  Credit note for{" "}
                  <Link
                    href={`/invoices/${displayInvoice.original_invoice_id}`}
                    className="text-indigo-600 hover:text-indigo-900 underline"
                  >
                    original invoice
                  </Link>
                </>
              ) : (
                "Invoice details and information"
              )}
            </p>
          </div>
          
          {/* Action Buttons - Right aligned */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {!isViewingOldVersion && (
              <PDFGenerator invoice={displayInvoice} profile={profile} />
            )}
            {displayInvoice.is_active &&
              !isViewingOldVersion &&
              !isInvoiceLocked(displayInvoice) && (
                <Link
                  href={`/invoices/${displayInvoice.id}/edit`}
                  className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  Edit
                </Link>
              )}
            {/* Secondary Actions Menu */}
            <InvoiceActionsMenu
              invoice={displayInvoice}
              isViewingOldVersion={isViewingOldVersion}
            />
          </div>
        </div>
      </div>

      {/* Invoice Details Card */}
      <div className="bg-white shadow-sm rounded-lg overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-200">
          <h2 className="font-heading text-lg font-medium text-gray-900">
            Invoice Information
          </h2>
        </div>
        <div className="px-6 py-5">
          <dl className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
            <div>
              <dt className="text-sm font-medium text-gray-500">
                Invoice Number
              </dt>
              <dd className="mt-1 text-sm text-gray-900 demo-blur">
                {displayInvoice.invoice_number}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Status</dt>
              <dd className="mt-1">
                <span
                  className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                    displayInvoice.status
                  )}`}
                >
                  {displayInvoice.status}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Issue Date</dt>
              <dd className="mt-1 text-sm text-gray-900">
                {formatDate(displayInvoice.issue_date)}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Year</dt>
              <dd className="mt-1 text-sm text-gray-900">{displayInvoice.year}</dd>
            </div>
            {displayInvoice.date_paid && (
              <div>
                <dt className="text-sm font-medium text-gray-500">Date Paid</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {formatDate(displayInvoice.date_paid)}
                </dd>
              </div>
            )}
            <div>
              <dt className="text-sm font-medium text-gray-500">Paid</dt>
              <dd className="mt-1 text-sm text-gray-900">
                {displayInvoice.paid ? (
                  <span className="text-green-600 font-medium">Yes</span>
                ) : (
                  <span className="text-gray-500">No</span>
                )}
              </dd>
            </div>
            {displayInvoice.creation_quarter && (
              <div>
                <dt className="text-sm font-medium text-gray-500">
                  Creation Quarter
                </dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {displayInvoice.creation_quarter}
                </dd>
              </div>
            )}
            {displayInvoice.paid_quarter && (
              <div>
                <dt className="text-sm font-medium text-gray-500">
                  Paid Quarter
                </dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {displayInvoice.paid_quarter}
                </dd>
              </div>
            )}
            <div>
              <dt className="text-sm font-medium text-gray-500">
                Total Amount
              </dt>
              <dd className="mt-1 font-numeric tabular-nums text-lg font-semibold text-gray-900 demo-blur">
                {formatCurrency(displayInvoice.order_total, displayInvoice.currency)}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Currency</dt>
              <dd className="mt-1 text-sm text-gray-900">
                {displayInvoice.currency || "EUR"}
              </dd>
            </div>
            {displayInvoice.tags && displayInvoice.tags.length > 0 && (
              <div className="sm:col-span-2">
                <dt className="text-sm font-medium text-gray-500">Tags</dt>
                <dd className="mt-1 flex flex-wrap gap-2">
                  {displayInvoice.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="inline-flex px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded"
                    >
                      {tag}
                    </span>
                  ))}
                </dd>
              </div>
            )}
            {displayInvoice.pdf_filename && (
              <div className="sm:col-span-2">
                <dt className="text-sm font-medium text-gray-500">
                  PDF Filename
                </dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {displayInvoice.pdf_filename}
                </dd>
              </div>
            )}
            {/* RIB snapshot display - deprecated rib_credit_agricole removed */}
            {displayInvoice.created_at && (
              <div>
                <dt className="text-sm font-medium text-gray-500">
                  Created At
                </dt>
                <dd className="mt-1 text-sm text-gray-500">
                  {formatDate(displayInvoice.created_at)}
                </dd>
              </div>
            )}
            {displayInvoice.updated_at && (
              <div>
                <dt className="text-sm font-medium text-gray-500">
                  Last Updated
                </dt>
                <dd className="mt-1 text-sm text-gray-500">
                  {formatDate(displayInvoice.updated_at)}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      {/* Customer Information Card */}
      <div className="mt-6 bg-white shadow-sm rounded-lg overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-200">
          <h2 className="font-heading text-lg font-medium text-gray-900">
            Customer Information
          </h2>
        </div>
        <div className="px-6 py-5">
          <dl className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
            <div>
              <dt className="text-sm font-medium text-gray-500">
                Customer Name
              </dt>
              <dd className="mt-1 text-sm font-medium text-gray-900 demo-blur">
                {displayInvoice.customer.name}
              </dd>
            </div>
            {displayInvoice.customer.billing_name && (
              <div>
                <dt className="text-sm font-medium text-gray-500">
                  Billing Name
                </dt>
                <dd className="mt-1 text-sm text-gray-900 demo-blur">
                  {displayInvoice.customer.billing_name}
                </dd>
              </div>
            )}
            {(displayInvoice.customer.street1 ||
              displayInvoice.customer.city ||
              displayInvoice.customer.country) && (
              <div className="sm:col-span-2">
                <dt className="text-sm font-medium text-gray-500">Address</dt>
                <dd className="mt-1 text-sm text-gray-900 demo-blur">
                  {formatAddress(displayInvoice.customer)}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      {/* Invoice Items Card (if items exist) */}
      {displayInvoice.items && displayInvoice.items.length > 0 && (
        <div className="mt-6 bg-white shadow-sm rounded-lg overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-200">
            <h2 className="font-heading text-lg font-medium text-gray-900">Line Items</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Description
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Quantity
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Unit Price
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {displayInvoice.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 demo-blur">
                      {item.description}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">
                      {item.quantity || 1}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right demo-blur">
                      {formatCurrency(item.unit_price, displayInvoice.currency)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 text-right demo-blur">
                      {formatCurrency(item.line_total, displayInvoice.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-50">
                <tr>
                  <td
                    colSpan={3}
                    className="px-6 py-4 text-right text-sm font-medium text-gray-900"
                  >
                    Total
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right font-numeric tabular-nums text-sm font-bold text-gray-900 demo-blur">
                    {formatCurrency(displayInvoice.order_total, displayInvoice.currency)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Payment Details (RIB) Card */}
      {displayInvoice.rib_snapshot && (
        <div className="mt-6 bg-white shadow-sm rounded-lg overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-200">
            <h2 className="font-heading text-lg font-medium text-gray-900">
              Payment Details
            </h2>
          </div>
          <div className="px-6 py-5">
            <dl className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
              {(() => {
                const rib = displayInvoice.rib_snapshot as {
                  label?: string
                  bank_name?: string
                  account_holder?: string
                  iban?: string
                  bic?: string
                  additional_info?: string
                }
                return (
                  <>
                    {rib.label && (
                      <div className="sm:col-span-2">
                        <dt className="text-sm font-medium text-gray-500">Account Label</dt>
                        <dd className="mt-1 text-sm font-medium text-gray-900 demo-blur">{rib.label}</dd>
                      </div>
                    )}
                    {rib.account_holder && (
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Account Holder</dt>
                        <dd className="mt-1 text-sm text-gray-900 demo-blur">{rib.account_holder}</dd>
                      </div>
                    )}
                    {rib.bank_name && (
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Bank Name</dt>
                        <dd className="mt-1 text-sm text-gray-900 demo-blur">{rib.bank_name}</dd>
                      </div>
                    )}
                    {rib.iban && (
                      <div>
                        <dt className="text-sm font-medium text-gray-500">IBAN</dt>
                        <dd className="mt-1 text-sm text-gray-900 font-mono demo-blur">{rib.iban}</dd>
                      </div>
                    )}
                    {rib.bic && (
                      <div>
                        <dt className="text-sm font-medium text-gray-500">BIC</dt>
                        <dd className="mt-1 text-sm text-gray-900 font-mono demo-blur">{rib.bic}</dd>
                      </div>
                    )}
                    {rib.additional_info && (
                      <div className="sm:col-span-2">
                        <dt className="text-sm font-medium text-gray-500">Additional Info</dt>
                        <dd className="mt-1 text-sm text-gray-900 demo-blur">{rib.additional_info}</dd>
                      </div>
                    )}
                  </>
                )
              })()}
            </dl>
          </div>
        </div>
      )}
      </div>

      {/* Sidebar */}
      <div className="lg:w-80 space-y-6">
        {/* Share Panel */}
        {!isViewingOldVersion && (
          <InvoiceSharePanel
            invoiceId={id}
            invoiceNumber={displayInvoice.invoice_number}
            existingShareLinks={shareLinks}
            baseUrl={baseUrl}
            isActive={invoice.is_active}
          />
        )}

        {/* Version Sidebar */}
        {versions.length > 0 && (
          <InvoiceVersionSidebar
            invoiceId={id}
            versions={versions}
            currentVersionNumber={currentVersionNumber}
            selectedVersionNumber={selectedVersionNumber}
          />
        )}
      </div>
    </div>
  );
}

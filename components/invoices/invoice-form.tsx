"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createInvoiceAction } from "@/app/(dashboard)/invoices/new/actions";
import { updateInvoiceAction } from "@/app/(dashboard)/invoices/[id]/edit/actions";
import CreateCustomerModal from "@/components/customers/create-customer-modal";
import TagsAutocomplete from "@/components/invoices/tags-autocomplete";
import LineItemsEditor from "@/components/invoices/line-items-editor";
import type { Customer, Rib } from "@/lib/types/database";
import type { InvoiceWithRelations } from "@/lib/db/invoices";

interface InvoiceFormProps {
  customers: Customer[];
  ribs?: Rib[];
  defaultRibId?: string | null;
  defaultInvoiceNumber?: string;
  defaultIssueDate?: string;
  defaultCustomerId?: string;
  invoice?: InvoiceWithRelations;
  mode?: "create" | "edit";
}

export default function InvoiceForm({
  customers,
  ribs = [],
  defaultRibId = null,
  defaultInvoiceNumber = "",
  defaultIssueDate = new Date().toISOString().split("T")[0],
  defaultCustomerId,
  invoice,
  mode = "create",
}: InvoiceFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [showCustomerModal, setShowCustomerModal] = useState(false);

  // Form state - initialize from invoice if editing, then defaultCustomerId, otherwise empty
  const [customerId, setCustomerId] = useState<string>(
    invoice?.customer_id || defaultCustomerId || ""
  );
  const [invoiceNumber, setInvoiceNumber] = useState(
    invoice?.invoice_number || defaultInvoiceNumber
  );
  const [issueDate, setIssueDate] = useState(
    invoice?.issue_date || defaultIssueDate
  );
  const [orderTotal, setOrderTotal] = useState(
    invoice?.order_total.toString() || ""
  );
  const [currency, setCurrency] = useState(invoice?.currency || "EUR");
  const [status, setStatus] = useState(invoice?.status || "draft");
  const [paid, setPaid] = useState(invoice?.paid || false);
  const [datePaid, setDatePaid] = useState(
    invoice?.date_paid || ""
  );
  const [ribId, setRibId] = useState<string>(
    invoice?.rib_id || defaultRibId || ""
  );
  const [tags, setTags] = useState(
    invoice?.tags?.join(", ") || ""
  );
  const [lineItems, setLineItems] = useState<Array<{
    id?: string;
    description: string;
    quantity: number;
    unit_price: number;
    line_total: number;
    sort_order: number;
  }>>(() => {
    if (invoice?.items && invoice.items.length > 0) {
      return invoice.items.map((item) => ({
        id: item.id,
        description: item.description,
        quantity: item.quantity || 1,
        unit_price: Number(item.unit_price),
        line_total: Number(item.line_total),
        sort_order: item.sort_order || 0,
      }));
    }
    // Start with one empty row for new invoices
    return mode === "create"
      ? [
          {
            description: "",
            quantity: 1,
            unit_price: 0,
            line_total: 0,
            sort_order: 0,
          },
        ]
      : [];
  });
  const [useLineItemsTotal, setUseLineItemsTotal] = useState(
    () => {
      // Auto-enable if editing and has items, or creating with initial empty row
      if (invoice?.items && invoice.items.length > 0) {
        return true;
      }
      // For new invoices, start with auto-calculate enabled if we have the initial row
      return mode === "create";
    }
  );

  const handleCustomerCreated = (newCustomerId: string) => {
    setCustomerId(newCustomerId);
    // Refresh to get updated customer list
    router.refresh();
  };

  // Calculate total from line items
  const lineItemsTotal = lineItems.reduce(
    (sum, item) => sum + item.line_total,
    0
  );

  // Update order total when line items change
  useEffect(() => {
    if (useLineItemsTotal && lineItems.length > 0) {
      setOrderTotal(lineItemsTotal.toFixed(2));
    }
  }, [lineItemsTotal, useLineItemsTotal, lineItems.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!customerId) {
      setError("Please select or create a customer");
      return;
    }

    startTransition(async () => {
      const formData = new FormData();
      formData.append("customer_id", customerId);
      formData.append("invoice_number", invoiceNumber);
      formData.append("issue_date", issueDate);
      formData.append("order_total", orderTotal);
      formData.append("currency", currency);
      formData.append("status", status);
      formData.append("paid", paid.toString());
      if (datePaid) formData.append("date_paid", datePaid);
      if (ribId) formData.append("rib_id", ribId);
      if (tags.trim()) {
        // Split tags by comma and trim each
        const tagsArray = tags.split(",").map((tag) => tag.trim()).filter(Boolean);
        formData.append("tags", JSON.stringify(tagsArray));
      }

      // Add line items
      const validLineItems = lineItems.filter(
        (item) => item.description.trim() !== ""
      );
      if (validLineItems.length > 0) {
        formData.append("line_items", JSON.stringify(validLineItems));
      }

      // Use line items total if available, otherwise use manual total
      const finalTotal =
        useLineItemsTotal && validLineItems.length > 0
          ? lineItemsTotal.toFixed(2)
          : orderTotal;
      formData.set("order_total", finalTotal);

      let result;
      if (mode === "edit" && invoice?.id) {
        result = await updateInvoiceAction(invoice.id, formData);
      } else {
        result = await createInvoiceAction(formData);
      }

      if (result?.error) {
        setError(result.error);
      } else if (result?.success && result.invoiceId) {
        // Redirect to the invoice detail page
        router.push(`/invoices/${result.invoiceId}`);
      }
    });
  };

  return (
      <div className="bg-white shadow-sm rounded-lg overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">
            {mode === "edit" ? "Edit Invoice Details" : "Invoice Details"}
          </h2>
        </div>

      <form onSubmit={handleSubmit} className="px-6 py-5 space-y-6">
        {error && (
          <div className="rounded-md bg-red-50 p-4">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {/* Customer Selection */}
        <div>
          <label
            htmlFor="customer_id"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Customer <span className="text-red-500">*</span>
          </label>
          <div className="space-y-2">
            <select
              id="customer_id"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              required
              className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            >
              <option value="">Select a customer...</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowCustomerModal(true)}
              className="text-sm text-indigo-600 hover:text-indigo-900"
            >
              + Create new customer
            </button>
          </div>
        </div>

        {/* Invoice Number */}
        <div>
          <label
            htmlFor="invoice_number"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Invoice Number <span className="text-red-500">*</span>
          </label>
          <input
            id="invoice_number"
            type="text"
            value={invoiceNumber}
            onChange={(e) => setInvoiceNumber(e.target.value)}
            required
            className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          />
        </div>

        {/* Issue Date */}
        <div>
          <label
            htmlFor="issue_date"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Issue Date <span className="text-red-500">*</span>
          </label>
          <input
            id="issue_date"
            type="date"
            value={issueDate}
            onChange={(e) => setIssueDate(e.target.value)}
            required
            className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          />
        </div>

        {/* Line Items Editor */}
        <div>
          <LineItemsEditor
            items={lineItems}
            onChange={setLineItems}
            currency={currency}
          />
        </div>

        {/* Total Amount */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label
              htmlFor="order_total"
              className="block text-sm font-medium text-gray-700"
            >
              Total Amount <span className="text-red-500">*</span>
            </label>
            {lineItems.length > 0 && (
              <label className="flex items-center text-sm text-gray-600">
                <input
                  type="checkbox"
                  checked={useLineItemsTotal}
                  onChange={(e) => {
                    setUseLineItemsTotal(e.target.checked);
                    if (e.target.checked) {
                      setOrderTotal(lineItemsTotal.toFixed(2));
                    }
                  }}
                  className="mr-2 h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                />
                Auto-calculate from line items
              </label>
            )}
          </div>
          <input
            id="order_total"
            type="number"
            step="0.01"
            min="0"
            value={orderTotal}
            onChange={(e) => {
              setOrderTotal(e.target.value);
              setUseLineItemsTotal(false);
            }}
            required
            className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            placeholder="0.00"
            readOnly={useLineItemsTotal && lineItems.length > 0}
          />
          {useLineItemsTotal && lineItems.length > 0 && (
            <p className="mt-1 text-xs text-gray-500">
              Total is automatically calculated from line items. Uncheck to
              override manually.
            </p>
          )}
        </div>

        {/* Currency */}
        <div>
          <label
            htmlFor="currency"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Currency
          </label>
          <select
            id="currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          >
            <option value="EUR">EUR</option>
            <option value="USD">USD</option>
            <option value="GBP">GBP</option>
            <option value="CAD">CAD</option>
          </select>
        </div>

        {/* Status */}
        <div>
          <label
            htmlFor="status"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Status
          </label>
          <select
            id="status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          >
            <option value="draft">Draft</option>
            <option value="sent">Sent</option>
            <option value="unpaid">Unpaid</option>
            <option value="paid">Paid</option>
            <option value="overdue">Overdue</option>
          </select>
        </div>

        {/* Paid */}
        <div>
          <div className="flex items-center">
            <input
              id="paid"
              type="checkbox"
              checked={paid}
              onChange={(e) => setPaid(e.target.checked)}
              className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
            />
            <label
              htmlFor="paid"
              className="ml-2 block text-sm text-gray-900"
            >
              Mark as paid
            </label>
          </div>
        </div>

        {/* Date Paid */}
        {paid && (
          <div>
            <label
              htmlFor="date_paid"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Date Paid
            </label>
            <input
              id="date_paid"
              type="date"
              value={datePaid}
              onChange={(e) => setDatePaid(e.target.value)}
              className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            />
            <p className="mt-1 text-xs text-gray-500">
              Paid quarter will be automatically calculated from this date
            </p>
          </div>
        )}

        {/* Payment Account (RIB) */}
        {ribs.length > 0 && (
          <div>
            <label
              htmlFor="rib_id"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Payment Account (RIB)
            </label>
            <p className="text-xs text-gray-500 mb-2">
              Select which bank account/RIB should appear on this invoice.
            </p>
            <select
              id="rib_id"
              name="rib_id"
              value={ribId}
              onChange={(e) => setRibId(e.target.value)}
              className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            >
              <option value="">No RIB selected</option>
              {ribs.map((rib) => (
                <option key={rib.id} value={rib.id}>
                  {rib.label} — {rib.iban}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Tags */}
        <div>
          <label
            htmlFor="tags"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Tags
          </label>
          <TagsAutocomplete
            value={tags}
            onChange={setTags}
            placeholder="Comma-separated tags (e.g., urgent, client-a)"
          />
        </div>

        {/* Submit Button */}
        <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
          <Link
            href={mode === "edit" && invoice ? `/invoices/${invoice.id}` : "/"}
            className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isPending || !customerId}
            className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPending
              ? mode === "edit"
                ? "Updating..."
                : "Creating..."
              : mode === "edit"
                ? "Update Invoice"
                : "Create Invoice"}
          </button>
        </div>
      </form>

      {/* Customer Creation Modal */}
      <CreateCustomerModal
        isOpen={showCustomerModal}
        onClose={() => setShowCustomerModal(false)}
        onSuccess={handleCustomerCreated}
      />
    </div>
  );
}

import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getInvoiceById } from "@/lib/db/invoices";
import { getCustomers } from "@/lib/db/customers";
import { getActiveRibsForUser } from "@/lib/db/ribs";
import { isInvoiceLocked } from "@/lib/utils/invoiceLocking";
import InvoiceForm from "@/components/invoices/invoice-form";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditInvoicePage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch invoice and customers
  let invoice;
  try {
    invoice = await getInvoiceById(id);
  } catch (error) {
    notFound();
  }

  // Redirect if invoice is locked (Edit button should be hidden, but double-check here)
  if (isInvoiceLocked(invoice)) {
    redirect(`/invoices/${id}`);
  }

  const customers = await getCustomers();
  const ribs = await getActiveRibsForUser();

  return (
    <div>
      {/* Header with back button */}
      <div className="mb-6">
        <Link
          href={`/invoices/${id}`}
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
          Back to Invoice
        </Link>
        <h1 className="text-3xl font-bold text-gray-900">
          Edit Invoice {invoice.invoice_number}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Update invoice details
        </p>
      </div>

      {/* Invoice Form */}
      <InvoiceForm
        customers={customers}
        ribs={ribs}
        invoice={invoice}
        mode="edit"
      />
    </div>
  );
}


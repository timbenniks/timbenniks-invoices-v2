import { redirect } from "next/navigation";
import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCustomers } from "@/lib/db/customers";
import { getNextInvoiceNumber } from "@/lib/db/invoices";
import { getActiveRibsForUser, getDefaultRibForUser } from "@/lib/db/ribs";
import InvoiceForm from "@/components/invoices/invoice-form";

interface PageProps {
  searchParams: Promise<{ customer_id?: string }>;
}

export default async function NewInvoicePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const defaultCustomerId = params.customer_id || undefined;
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch existing customers for dropdown
  const customers = await getCustomers();

  // Fetch active RIBs for dropdown
  const ribs = await getActiveRibsForUser();
  // Get default RIB (or fall back to first active RIB if no default is set)
  const defaultRib = await getDefaultRibForUser();
  const defaultRibId = defaultRib?.id || (ribs.length > 0 ? ribs[0].id : null);

  // Generate default invoice number for current year
  const currentYear = new Date().getFullYear();
  const defaultInvoiceNumber = await getNextInvoiceNumber(currentYear);

  return (
    <div>
      {/* Header with back button */}
      <div className="mb-6">
        <Link
          href="/"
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
        <h1 className="text-3xl font-bold text-gray-900">Create New Invoice</h1>
        <p className="mt-1 text-sm text-gray-500">
          Fill in the details to create a new invoice
        </p>
      </div>

      {/* Invoice Form */}
      <InvoiceForm
        customers={customers}
        ribs={ribs}
        defaultRibId={defaultRibId}
        defaultInvoiceNumber={defaultInvoiceNumber}
        defaultIssueDate={new Date().toISOString().split("T")[0]}
        defaultCustomerId={defaultCustomerId}
      />
    </div>
  );
}


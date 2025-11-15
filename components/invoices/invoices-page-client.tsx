"use client";

import type { InvoiceWithRelations } from "@/lib/db/invoices";
import InvoiceTable from "./invoice-table";

interface InvoicesPageClientProps {
  invoices: InvoiceWithRelations[];
}

export default function InvoicesPageClient({
  invoices,
}: InvoicesPageClientProps) {
  // All filtering is now done server-side via URL search params
  // Just render the table with the filtered invoices
  return <InvoiceTable invoices={invoices} />;
}


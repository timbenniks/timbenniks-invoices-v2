"use server";

import { revalidatePath } from "next/cache";
import { createCustomer } from "@/lib/db/customers";
import { createInvoice } from "@/lib/db/invoices";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requireAuth } from "@/lib/utils/auth";
import { parseInvoiceFormData, validateInvoiceFormData } from "@/lib/utils/invoice-form";
import { extractCustomerFormData } from "@/lib/utils/form-data";
import type { InvoiceInsert, RibSnapshot } from "@/lib/types/database";
import { logActivity } from "@/lib/db/activity";
import { createInvoiceVersion } from "@/lib/db/invoiceVersions";
import { getRibById } from "@/lib/db/ribs";

export async function createCustomerAction(formData: FormData) {
  try {
    const customerData = extractCustomerFormData(formData);
    const customer = await createCustomer(customerData);
    return { success: true, customerId: customer.id };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Failed to create customer",
    };
  }
}

export async function getExistingTags() {
  const userId = await requireAuth().catch(() => null);
  if (!userId) return [];
  
  const supabase = await createServerSupabaseClient();

  try {
    const query: any = supabase
      .from("invoices")
      .select("tags")
      .eq("user_id", userId)
      .not("tags", "is", null);
    
    const { data, error } = await query;

    if (error) throw error;

    // Collect all unique tags from all invoices
    const allTags = new Set<string>();
    if (data && Array.isArray(data)) {
      data.forEach((invoice: { tags: string[] | null }) => {
        if (invoice.tags && Array.isArray(invoice.tags)) {
          invoice.tags.forEach((tag: string) => {
            if (tag && typeof tag === "string") {
              allTags.add(tag.trim());
            }
          });
        }
      });
    }

    return Array.from(allTags).sort();
  } catch (error) {
    console.error("Error fetching tags:", error);
    return [];
  }
}

export async function createInvoiceAction(formData: FormData) {
  const parsed = parseInvoiceFormData(formData);
  const validation = validateInvoiceFormData(parsed);
  
  if (validation.error) {
    return { error: validation.error };
  }

  try {
    // Handle RIB snapshot
    let ribId: string | null = null;
    let ribSnapshot: RibSnapshot | null = null;

    if (parsed.ribId) {
      const rib = await getRibById(parsed.ribId);
      if (rib && rib.is_active) {
        ribId = rib.id;
        ribSnapshot = {
          label: rib.label,
          bank_name: rib.bank_name,
          account_holder: rib.account_holder,
          iban: rib.iban,
          bic: rib.bic,
          additional_info: rib.additional_info,
        };
      }
    }

    const invoiceData: Omit<InvoiceInsert, "user_id"> = {
      customer_id: parsed.customerId,
      invoice_number: parsed.invoiceNumber,
      issue_date: parsed.issueDate,
      year: parsed.year,
      order_total: parsed.orderTotal,
      currency: parsed.currency,
      status: parsed.status,
      paid: parsed.paid,
      date_paid: parsed.datePaid,
      creation_quarter: parsed.creationQuarter,
      paid_quarter: parsed.paidQuarter,
      rib_id: ribId,
      rib_snapshot: ribSnapshot as any, // JSONB type
      rib_credit_agricole: parsed.ribCreditAgricole, // Deprecated, kept for backward compatibility
      tags: parsed.tags,
      document_type: "invoice", // Default to invoice
      locked_at: null,
      original_invoice_id: null,
    };

    const invoice = await createInvoice(invoiceData, parsed.lineItems);
    
    // Create version snapshot (non-blocking)
    const version = await createInvoiceVersion(invoice.id, 'created').catch(() => {
      // Ignore errors - versioning should not break the primary operation
      return null;
    });
    
    // Log activity (non-blocking)
    await logActivity({
      entityType: 'invoice',
      entityId: invoice.id,
      action: 'created',
      message: version
        ? `Invoice ${invoice.invoice_number} created (v${version.version_number})`
        : `Invoice ${invoice.invoice_number} created for ${invoice.customer.name}`,
      metadata: {
        invoice_number: invoice.invoice_number,
        customer_id: invoice.customer_id,
        customer_name: invoice.customer.name,
        version_number: version?.version_number,
      },
    }).catch(() => {
      // Ignore errors - activity logging should not break the primary operation
    });
    
    revalidatePath("/");
    return { success: true, invoiceId: invoice.id };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Failed to create invoice",
    };
  }
}

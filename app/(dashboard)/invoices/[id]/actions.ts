"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requireAuth } from "@/lib/utils/auth";
import { logActivity } from "@/lib/db/activity";
import { createInvoiceVersion } from "@/lib/db/invoiceVersions";
import { isInvoiceLocked, canInvoiceBeLocked } from "@/lib/utils/invoiceLocking";
import { getInvoiceById, createInvoice, getNextInvoiceNumber } from "@/lib/db/invoices";
import type { InvoiceInsert } from "@/lib/types/database";

export async function softDeleteInvoiceAction(id: string) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  try {
    // Fetch invoice to get invoice_number, customer info, etc.
    const fetchQuery: any = supabase
      .from("invoices")
      .select("id, invoice_number, customer_id, customer:customers(name)")
      .eq("id", id)
      .eq("user_id", user.id);
    const { data: invoice, error: fetchError } = await fetchQuery.single();

    if (fetchError || !invoice) {
      return { error: "Invoice not found" };
    }

    const invoiceData = invoice as {
      id: string;
      invoice_number: string;
      customer_id: string;
      customer: { name: string } | null;
    };

    // Soft delete invoice and its invoice_items
    const now = new Date().toISOString();
    
    const invoiceQuery: any = (supabase.from("invoices") as any).update({ is_active: false, deleted_at: now } as any);
    const { error: invoiceError } = await invoiceQuery.eq("id", id).eq("user_id", user.id);

    if (invoiceError) {
      return { error: "Failed to archive invoice" };
    }

    // Soft delete all invoice items
    const itemsQuery: any = (supabase.from("invoice_items") as any).update({ is_active: false, deleted_at: now } as any);
    const { error: itemsError } = await itemsQuery.eq("invoice_id", id);

    if (itemsError) {
      console.error("Failed to archive invoice items:", itemsError);
      // Don't fail the whole operation if items update fails
    }

    // Create version snapshot (non-blocking) - must happen after soft delete
    const version = await createInvoiceVersion(id, 'deleted').catch(() => {
      // Ignore errors - versioning should not break the primary operation
      return null;
    });

    // Log activity (non-blocking)
    await logActivity({
      entityType: "invoice",
      entityId: id,
      action: "deleted",
      message: version
        ? `Invoice ${invoiceData.invoice_number} archived (v${version.version_number})`
        : `Invoice ${invoiceData.invoice_number} archived`,
      metadata: {
        invoice_number: invoiceData.invoice_number,
        deleted_at: now,
        customer_id: invoiceData.customer_id,
        customer_name: invoiceData.customer?.name,
        version_number: version?.version_number,
      },
    }).catch(() => {
      // Ignore errors - activity logging should not break the primary operation
    });

    revalidatePath("/invoices");
    revalidatePath(`/invoices/${id}`);
    return { success: true };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Failed to archive invoice",
    };
  }
}

export async function restoreInvoiceAction(id: string) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  try {
    // Fetch invoice to get invoice_number
    const fetchQuery: any = supabase
      .from("invoices")
      .select("id, invoice_number, customer_id, customer:customers(name)")
      .eq("id", id)
      .eq("user_id", user.id);
    const { data: invoice, error: fetchError } = await fetchQuery.single();

    if (fetchError || !invoice) {
      return { error: "Invoice not found" };
    }

    const invoiceData = invoice as {
      id: string;
      invoice_number: string;
      customer_id: string;
      customer: { name: string } | null;
    };

    // Restore invoice and its invoice_items
    const invoiceQuery: any = (supabase.from("invoices") as any).update({ is_active: true, deleted_at: null } as any);
    const { error: invoiceError } = await invoiceQuery.eq("id", id).eq("user_id", user.id);

    if (invoiceError) {
      return { error: "Failed to restore invoice" };
    }

    // Restore all invoice items
    const itemsQuery: any = (supabase.from("invoice_items") as any).update({ is_active: true, deleted_at: null } as any);
    const { error: itemsError } = await itemsQuery.eq("invoice_id", id);

    if (itemsError) {
      console.error("Failed to restore invoice items:", itemsError);
      // Don't fail the whole operation if items update fails
    }

    // Create version snapshot (non-blocking) - must happen after restore
    const version = await createInvoiceVersion(id, 'restored').catch(() => {
      // Ignore errors - versioning should not break the primary operation
      return null;
    });

    // Log activity (non-blocking)
    await logActivity({
      entityType: "invoice",
      entityId: id,
      action: "updated",
      message: version
        ? `Invoice ${invoiceData.invoice_number} restored (v${version.version_number})`
        : `Invoice ${invoiceData.invoice_number} restored`,
      metadata: {
        invoice_number: invoiceData.invoice_number,
        restored: true,
        customer_id: invoiceData.customer_id,
        customer_name: invoiceData.customer?.name,
        version_number: version?.version_number,
      },
    }).catch(() => {
      // Ignore errors - activity logging should not break the primary operation
    });

    revalidatePath("/invoices");
    revalidatePath(`/invoices/${id}`);
    return { success: true };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Failed to restore invoice",
    };
  }
}

export async function lockInvoiceAction(id: string) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  try {
    // Fetch invoice
    const { data: invoice, error: fetchError } = await (supabase
      .from("invoices")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single() as any);

    if (fetchError || !invoice) {
      return { error: "Invoice not found" };
    }

    // Check if invoice is active
    if (!invoice.is_active) {
      return {
        error: "Archived invoices cannot be locked. Restore the invoice first.",
      };
    }

    // Check if already locked
    if (isInvoiceLocked(invoice)) {
      return { success: true, alreadyLocked: true };
    }

    // Check if invoice can be locked
    if (!canInvoiceBeLocked(invoice)) {
      return {
        error: "Invoice is not in a lockable state. It must have an invoice number and a positive total.",
      };
    }

    // Lock the invoice
    const now = new Date().toISOString();
    const invoiceQuery: any = (supabase.from("invoices") as any).update({ locked_at: now } as any);
    const { error: updateError } = await invoiceQuery.eq("id", id).eq("user_id", user.id);

    if (updateError) {
      return { error: updateError.message };
    }

    // Create version snapshot (non-blocking)
    const version = await createInvoiceVersion(id, "updated").catch(() => {
      return null;
    });

    // Log activity (non-blocking)
    await logActivity({
      entityType: "invoice",
      entityId: id,
      action: "updated",
      message: version
        ? `Invoice ${invoice.invoice_number} locked (v${version.version_number})`
        : `Invoice ${invoice.invoice_number} locked`,
      metadata: {
        invoice_number: invoice.invoice_number,
        locked_at: now,
        version_number: version?.version_number,
      },
    }).catch(() => {});

    revalidatePath(`/invoices/${id}`);
    revalidatePath("/invoices");
    return { success: true };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Failed to lock invoice",
    };
  }
}

export async function createCreditNoteAction(invoiceId: string) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  try {
    // Fetch original invoice
    const originalInvoice = await getInvoiceById(invoiceId);

    // Check if invoice is active
    if (!originalInvoice.is_active) {
      return {
        error:
          "Credit notes can only be created from active invoices. Restore the invoice first.",
      };
    }

    // Check if it's a normal invoice (not already a credit note)
    if (originalInvoice.document_type !== "invoice") {
      return {
        error: "Credit notes can only be created from normal invoices.",
      };
    }

    // Generate credit note number (use same year, format: CN-YYYY-XXXX)
    const year = originalInvoice.year;
    // Get the next invoice number to determine the sequence
    const nextNumber = await getNextInvoiceNumber(year);
    // Extract the number part (e.g., "0001" from "2025-0001")
    const numberMatch = nextNumber.match(/^\d{4}-(\d{4})$/);
    const numberPart = numberMatch ? numberMatch[1] : "0001";
    const creditNoteNumber = `CN-${year}-${numberPart}`;

    // Create credit note invoice (empty, user will add items in edit)
    const creditNoteData: Omit<InvoiceInsert, "user_id"> = {
      customer_id: originalInvoice.customer_id,
      invoice_number: creditNoteNumber,
      issue_date: new Date().toISOString().split("T")[0],
      year: year,
      order_total: 0, // User will define amount in edit
      currency: originalInvoice.currency || "EUR",
      status: "draft",
      paid: false,
      date_paid: null,
      creation_quarter: originalInvoice.creation_quarter,
      paid_quarter: null,
      rib_credit_agricole: originalInvoice.rib_credit_agricole,
      tags: null,
      document_type: "credit_note",
      original_invoice_id: invoiceId,
      locked_at: null,
      is_active: true,
      deleted_at: null,
    };

    const creditNote = await createInvoice(creditNoteData, []);

    // Create initial version (non-blocking)
    const version = await createInvoiceVersion(creditNote.id, "created").catch(
      () => {
        return null;
      }
    );

    // Log activity (non-blocking)
    await logActivity({
      entityType: "invoice",
      entityId: creditNote.id,
      action: "created",
      message: version
        ? `Credit note ${creditNoteNumber} created for invoice ${originalInvoice.invoice_number} (v${version.version_number})`
        : `Credit note ${creditNoteNumber} created for invoice ${originalInvoice.invoice_number}`,
      metadata: {
        invoice_number: creditNoteNumber,
        original_invoice_id: invoiceId,
        original_invoice_number: originalInvoice.invoice_number,
        document_type: "credit_note",
        version_number: version?.version_number,
      },
    }).catch(() => {});

    revalidatePath("/invoices");
    return { success: true, creditNoteId: creditNote.id };
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Failed to create credit note",
    };
  }
}


"use server";

import { revalidatePath } from "next/cache";
import { updateInvoice, getInvoiceById } from "@/lib/db/invoices";
import { parseInvoiceFormData, validateInvoiceFormData } from "@/lib/utils/invoice-form";
import type { InvoiceUpdate, RibSnapshot } from "@/lib/types/database";
import { logActivity } from "@/lib/db/activity";
import { createInvoiceVersion } from "@/lib/db/invoiceVersions";
import { isInvoiceLocked, areChangesOnlyMetadata } from "@/lib/utils/invoiceLocking";
import { getRibById } from "@/lib/db/ribs";

export async function updateInvoiceAction(
  invoiceId: string,
  formData: FormData
) {
  const parsed = parseInvoiceFormData(formData);
  const validation = validateInvoiceFormData(parsed);
  
  if (validation.error) {
    return { error: validation.error };
  }

  try {
    // Get old invoice to detect status changes and check lock status
    const oldInvoice = await getInvoiceById(invoiceId);
    
    // Check if invoice is locked
    if (isInvoiceLocked(oldInvoice)) {
      // Prevent item changes on locked invoices
      if (parsed.lineItems.length > 0) {
        return {
          error:
            "This invoice is locked and cannot be edited. Line items cannot be changed. To correct an amount, create a credit note instead.",
        };
      }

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

      // Prepare update data to check if changes are metadata-only
      const invoiceData: InvoiceUpdate = {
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
        rib_credit_agricole: parsed.ribCreditAgricole, // Deprecated
        tags: parsed.tags,
      };

      // Check if changes are only metadata
      if (!areChangesOnlyMetadata(oldInvoice, invoiceData)) {
        return {
          error:
            "This invoice is locked and cannot be edited. To correct an amount, create a credit note instead.",
        };
      }

      // Allow metadata-only changes
      const metadataOnlyUpdate: InvoiceUpdate = {
        tags: parsed.tags,
      };

      const invoice = await updateInvoice(invoiceId, metadataOnlyUpdate, undefined);

      // Log activity (non-blocking)
      await logActivity({
        entityType: "invoice",
        entityId: invoice.id,
        action: "updated",
        message: `Invoice ${invoice.invoice_number} metadata updated (locked invoice)`,
        metadata: {
          invoice_number: invoice.invoice_number,
          customer_id: invoice.customer_id,
          customer_name: invoice.customer.name,
        },
      }).catch(() => {});

      revalidatePath("/");
      revalidatePath(`/invoices/${invoiceId}`);
      return { success: true, invoiceId: invoice.id };
    }
    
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

    const invoiceData: InvoiceUpdate = {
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
      rib_credit_agricole: parsed.ribCreditAgricole, // Deprecated
      tags: parsed.tags,
    };

    const invoice = await updateInvoice(
      invoiceId,
      invoiceData,
      parsed.lineItems.length > 0 ? parsed.lineItems : undefined
    );
    
    // Determine version reason and create snapshot
    const statusChanged = oldInvoice.status !== invoice.status;
    const paidChanged = oldInvoice.paid !== invoice.paid;
    
    let versionReason: 'updated' | 'status_changed' = 'updated'
    if (statusChanged) {
      versionReason = 'status_changed'
    }
    
    // Create version snapshot (non-blocking)
    const version = await createInvoiceVersion(invoice.id, versionReason).catch(() => {
      // Ignore errors - versioning should not break the primary operation
      return null;
    });
    
    // Log activity (non-blocking)
    if (statusChanged && invoice.status === 'paid') {
      // Special case: invoice marked as paid
      await logActivity({
        entityType: 'invoice',
        entityId: invoice.id,
        action: 'paid',
        message: version
          ? `Invoice ${invoice.invoice_number} marked as paid (v${version.version_number})`
          : `Invoice ${invoice.invoice_number} marked as paid`,
        metadata: {
          invoice_number: invoice.invoice_number,
          status_from: oldInvoice.status,
          status_to: invoice.status,
          customer_id: invoice.customer_id,
          customer_name: invoice.customer.name,
          version_number: version?.version_number,
        },
      }).catch(() => {});
    } else if (statusChanged) {
      // Status changed (but not to paid)
      await logActivity({
        entityType: 'invoice',
        entityId: invoice.id,
        action: 'status_changed',
        message: version
          ? `Invoice ${invoice.invoice_number} status changed from ${oldInvoice.status} to ${invoice.status} (v${version.version_number})`
          : `Invoice ${invoice.invoice_number} status changed from ${oldInvoice.status} to ${invoice.status}`,
        metadata: {
          invoice_number: invoice.invoice_number,
          status_from: oldInvoice.status,
          status_to: invoice.status,
          customer_id: invoice.customer_id,
          customer_name: invoice.customer.name,
          version_number: version?.version_number,
        },
      }).catch(() => {});
    } else {
      // Regular update
      await logActivity({
        entityType: 'invoice',
        entityId: invoice.id,
        action: 'updated',
        message: version
          ? `Invoice ${invoice.invoice_number} updated (v${version.version_number})`
          : `Invoice ${invoice.invoice_number} updated`,
        metadata: {
          invoice_number: invoice.invoice_number,
          customer_id: invoice.customer_id,
          customer_name: invoice.customer.name,
          version_number: version?.version_number,
        },
      }).catch(() => {});
    }
    
    revalidatePath("/");
    revalidatePath(`/invoices/${invoiceId}`);
    return { success: true, invoiceId: invoice.id };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Failed to update invoice",
    };
  }
}


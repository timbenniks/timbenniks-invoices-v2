"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requireAuth } from "@/lib/utils/auth";
import { logActivity } from "@/lib/db/activity";

export async function softDeleteCustomerAction(id: string) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  try {
    // Fetch customer to get name
    const fetchQuery: any = supabase
      .from("customers")
      .select("id, name")
      .eq("id", id)
      .eq("user_id", user.id);
    const { data: customer, error: fetchError } = await fetchQuery.single();

    if (fetchError || !customer) {
      return { error: "Customer not found" };
    }

    const customerData = customer as { id: string; name: string };

    // Soft delete customer
    const now = new Date().toISOString();
    const updateQuery: any = (supabase.from("customers") as any).update({ is_active: false, deleted_at: now } as any);
    const { error: updateError } = await updateQuery.eq("id", id).eq("user_id", user.id);

    if (updateError) {
      return { error: "Failed to archive customer" };
    }

    // Do NOT delete or deactivate past invoices - for accounting history we keep them.
    // Optionally, you can prevent new invoices being created for inactive customers at the form level.

    // Log activity (non-blocking)
    await logActivity({
      entityType: "customer",
      entityId: id,
      action: "deleted",
      message: `Customer "${customerData.name}" archived`,
      metadata: {
        customer_id: customerData.id,
        customer_name: customerData.name,
        deleted_at: now,
      },
    }).catch(() => {
      // Ignore errors - activity logging should not break the primary operation
    });

    revalidatePath("/customers");
    revalidatePath("/invoices"); // if customer lists are used there
    return { success: true };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Failed to archive customer",
    };
  }
}

export async function restoreCustomerAction(id: string) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  try {
    // Fetch customer to get name
    const fetchQuery: any = supabase
      .from("customers")
      .select("id, name")
      .eq("id", id)
      .eq("user_id", user.id);
    const { data: customer, error: fetchError } = await fetchQuery.single();

    if (fetchError || !customer) {
      return { error: "Customer not found" };
    }

    const customerData = customer as { id: string; name: string };

    // Restore customer
    const updateQuery: any = (supabase.from("customers") as any).update({ is_active: true, deleted_at: null } as any);
    const { error: updateError } = await updateQuery.eq("id", id).eq("user_id", user.id);

    if (updateError) {
      return { error: "Failed to restore customer" };
    }

    // Log activity (non-blocking)
    await logActivity({
      entityType: "customer",
      entityId: id,
      action: "updated",
      message: `Customer "${customerData.name}" restored`,
      metadata: {
        customer_id: customerData.id,
        customer_name: customerData.name,
        restored: true,
      },
    }).catch(() => {
      // Ignore errors - activity logging should not break the primary operation
    });

    revalidatePath("/customers");
    revalidatePath("/invoices");
    return { success: true };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Failed to restore customer",
    };
  }
}


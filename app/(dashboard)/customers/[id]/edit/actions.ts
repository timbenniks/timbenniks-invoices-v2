"use server";

import { revalidatePath } from "next/cache";
import { updateCustomer, getCustomerById } from "@/lib/db/customers";
import type { CustomerUpdate } from "@/lib/types/database";
import { logActivity } from "@/lib/db/activity";
import { extractCustomerFormData } from "@/lib/utils/form-data";

export async function updateCustomerAction(
  customerId: string,
  formData: FormData
) {
  try {
    const customerData: CustomerUpdate = extractCustomerFormData(formData);

    // Get old customer name for logging
    const oldCustomer = await getCustomerById(customerId);
    
    const customer = await updateCustomer(customerId, customerData);
    
    // Log activity (non-blocking)
    await logActivity({
      entityType: 'customer',
      entityId: customer.id,
      action: 'updated',
      message: `Customer "${customer.name}" updated`,
      metadata: {
        customer_id: customer.id,
        customer_name: customer.name,
        old_name: oldCustomer.name,
      },
    }).catch(() => {
      // Ignore errors - activity logging should not break the primary operation
    });
    
    revalidatePath("/customers");
    revalidatePath(`/customers/${customerId}`);
    return { success: true, customerId: customer.id };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Failed to update customer",
    };
  }
}


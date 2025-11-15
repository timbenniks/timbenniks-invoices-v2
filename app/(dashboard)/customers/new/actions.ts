"use server";

import { revalidatePath } from "next/cache";
import { createCustomer } from "@/lib/db/customers";
import { logActivity } from "@/lib/db/activity";
import { extractCustomerFormData } from "@/lib/utils/form-data";

export async function createCustomerAction(formData: FormData) {
  try {
    const customerData = extractCustomerFormData(formData);
    const customer = await createCustomer(customerData);
    
    // Log activity (non-blocking)
    await logActivity({
      entityType: 'customer',
      entityId: customer.id,
      action: 'created',
      message: `Customer "${customer.name}" created`,
      metadata: {
        customer_id: customer.id,
        customer_name: customer.name,
      },
    }).catch(() => {
      // Ignore errors - activity logging should not break the primary operation
    });
    
    revalidatePath("/customers");
    return { success: true, customerId: customer.id };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Failed to create customer",
    };
  }
}


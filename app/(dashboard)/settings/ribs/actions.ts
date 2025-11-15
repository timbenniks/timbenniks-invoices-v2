"use server";

import { revalidatePath } from "next/cache";
import { createRib, updateRib, deactivateRib, reactivateRib, deleteRib, setDefaultRib } from "@/lib/db/ribs";
import type { RibInsert } from "@/lib/types/database";

export async function createRibAction(formData: FormData) {
  const label = formData.get("label") as string;
  const bankName = formData.get("bank_name") as string | null;
  const accountHolder = formData.get("account_holder") as string | null;
  const iban = formData.get("iban") as string;
  const bic = formData.get("bic") as string | null;
  const additionalInfo = formData.get("additional_info") as string | null;

  if (!label || label.trim() === "") {
    return { error: "Label is required" };
  }

  if (!iban || iban.trim() === "") {
    return { error: "IBAN is required" };
  }

  try {
    const ribData: Omit<RibInsert, "user_id" | "created_at" | "updated_at"> = {
      label: label.trim(),
      bank_name: bankName?.trim() || null,
      account_holder: accountHolder?.trim() || null,
      iban: iban.trim(),
      bic: bic?.trim() || null,
      additional_info: additionalInfo?.trim() || null,
      is_active: true,
    };

    const rib = await createRib(ribData);
    revalidatePath("/settings/ribs");
    return { success: true, ribId: rib.id };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Failed to create RIB",
    };
  }
}

export async function updateRibAction(ribId: string, formData: FormData) {
  const label = formData.get("label") as string;
  const bankName = formData.get("bank_name") as string | null;
  const accountHolder = formData.get("account_holder") as string | null;
  const iban = formData.get("iban") as string;
  const bic = formData.get("bic") as string | null;
  const additionalInfo = formData.get("additional_info") as string | null;

  if (!label || label.trim() === "") {
    return { error: "Label is required" };
  }

  if (!iban || iban.trim() === "") {
    return { error: "IBAN is required" };
  }

  try {
    const ribData = {
      label: label.trim(),
      bank_name: bankName?.trim() || null,
      account_holder: accountHolder?.trim() || null,
      iban: iban.trim(),
      bic: bic?.trim() || null,
      additional_info: additionalInfo?.trim() || null,
    };

    await updateRib(ribId, ribData);
    revalidatePath("/settings/ribs");
    return { success: true };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Failed to update RIB",
    };
  }
}

export async function toggleRibActiveAction(ribId: string, isActive: boolean) {
  try {
    if (isActive) {
      await reactivateRib(ribId);
    } else {
      await deactivateRib(ribId);
    }
    revalidatePath("/settings/ribs");
    return { success: true };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Failed to update RIB status",
    };
  }
}

export async function deleteRibAction(ribId: string) {
  try {
    await deleteRib(ribId);
    revalidatePath("/settings/ribs");
    return { success: true };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Failed to delete RIB",
    };
  }
}

export async function setDefaultRibAction(ribId: string) {
  try {
    await setDefaultRib(ribId);
    revalidatePath("/settings/ribs");
    return { success: true };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Failed to set default RIB",
    };
  }
}


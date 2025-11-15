"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { createCreditNoteAction } from "@/app/(dashboard)/invoices/[id]/actions";

interface CreateCreditNoteButtonProps {
  invoiceId: string;
}

export function CreateCreditNoteButton({
  invoiceId,
}: CreateCreditNoteButtonProps) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleCreate = () => {
    startTransition(async () => {
      const result = await createCreditNoteAction(invoiceId);
      if (result.error) {
        alert(result.error);
      } else if (result.creditNoteId) {
        // Redirect to edit page for the new credit note
        router.push(`/invoices/${result.creditNoteId}/edit`);
      }
    });
  };

  return (
    <button
      onClick={handleCreate}
      disabled={isPending}
      className="px-4 py-2 border border-purple-300 rounded-md shadow-sm text-sm font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {isPending ? "Creating..." : "Create Credit Note"}
    </button>
  );
}


"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { lockInvoiceAction } from "@/app/(dashboard)/invoices/[id]/actions";
import { useState } from "react";

interface LockInvoiceButtonProps {
  invoiceId: string;
}

export function LockInvoiceButton({ invoiceId }: LockInvoiceButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [showConfirm, setShowConfirm] = useState(false);
  const router = useRouter();

  const handleLock = () => {
    startTransition(async () => {
      const result = await lockInvoiceAction(invoiceId);
      if (result.error) {
        alert(result.error);
      } else {
        router.refresh();
      }
    });
  };

  if (showConfirm) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-700">
          Lock this invoice?
        </span>
        <button
          onClick={handleLock}
          disabled={isPending}
          className="px-3 py-1.5 border border-green-300 rounded-md text-xs font-medium text-green-700 bg-green-50 hover:bg-green-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isPending ? "Locking..." : "Confirm"}
        </button>
        <button
          onClick={() => setShowConfirm(false)}
          disabled={isPending}
          className="px-3 py-1.5 border border-gray-300 rounded-md text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => setShowConfirm(true)}
      className="px-4 py-2 border border-green-300 rounded-md shadow-sm text-sm font-medium text-green-700 bg-green-50 hover:bg-green-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
    >
      Lock Invoice
    </button>
  );
}


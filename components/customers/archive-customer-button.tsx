"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { softDeleteCustomerAction, restoreCustomerAction } from "@/app/(dashboard)/customers/[id]/actions";
import { useState } from "react";

interface ArchiveCustomerButtonProps {
  customerId: string;
  customerName: string;
  isActive: boolean;
}

export function ArchiveCustomerButton({
  customerId,
  customerName,
  isActive,
}: ArchiveCustomerButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [showConfirm, setShowConfirm] = useState(false);
  const router = useRouter();

  const handleArchive = () => {
    startTransition(async () => {
      const result = await softDeleteCustomerAction(customerId);
      if (result.error) {
        alert(result.error);
      } else {
        router.refresh();
      }
    });
  };

  const handleRestore = () => {
    startTransition(async () => {
      const result = await restoreCustomerAction(customerId);
      if (result.error) {
        alert(result.error);
      } else {
        router.refresh();
      }
    });
  };

  if (!isActive) {
    return (
      <button
        onClick={handleRestore}
        disabled={isPending}
        className="px-4 py-2 border border-green-300 rounded-md shadow-sm text-sm font-medium text-green-700 bg-green-50 hover:bg-green-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isPending ? "Restoring..." : "Restore Customer"}
      </button>
    );
  }

  if (showConfirm) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-700">
          Archive this customer?
        </span>
        <button
          onClick={handleArchive}
          disabled={isPending}
          className="px-3 py-1.5 border border-red-300 rounded-md text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isPending ? "Archiving..." : "Confirm"}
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
      className="px-4 py-2 border border-red-300 rounded-md shadow-sm text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
    >
      Archive Customer
    </button>
  );
}


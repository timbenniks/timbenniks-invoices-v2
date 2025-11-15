"use client";

import { useState, useRef, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  lockInvoiceAction,
  createCreditNoteAction,
  softDeleteInvoiceAction,
  restoreInvoiceAction,
} from "@/app/(dashboard)/invoices/[id]/actions";
import { isInvoiceLocked } from "@/lib/utils/invoiceLocking";
import type { InvoiceWithRelations } from "@/lib/db/invoices";

interface InvoiceActionsMenuProps {
  invoice: InvoiceWithRelations;
  isViewingOldVersion: boolean;
}

export function InvoiceActionsMenu({
  invoice,
  isViewingOldVersion,
}: InvoiceActionsMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showLockConfirm, setShowLockConfirm] = useState(false);
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false);
  const [isPending, startTransition] = useTransition();
  const menuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Close menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setShowLockConfirm(false);
        setShowArchiveConfirm(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }
  }, [isOpen]);

  const locked = isInvoiceLocked(invoice);
  const canLock =
    invoice.is_active &&
    !isViewingOldVersion &&
    !locked &&
    invoice.document_type === "invoice";
  const canCreateCreditNote =
    invoice.is_active &&
    !isViewingOldVersion &&
    invoice.document_type === "invoice" &&
    (locked || invoice.status === "sent" || invoice.status === "paid");

  const handleLock = () => {
    startTransition(async () => {
      const result = await lockInvoiceAction(invoice.id);
      if (result.error) {
        alert(result.error);
      } else {
        setIsOpen(false);
        setShowLockConfirm(false);
        router.refresh();
      }
    });
  };

  const handleCreateCreditNote = () => {
    startTransition(async () => {
      const result = await createCreditNoteAction(invoice.id);
      if (result.error) {
        alert(result.error);
      } else if (result.creditNoteId) {
        setIsOpen(false);
        router.push(`/invoices/${result.creditNoteId}/edit`);
      }
    });
  };

  const handleArchive = () => {
    startTransition(async () => {
      const result = await softDeleteInvoiceAction(invoice.id);
      if (result.error) {
        alert(result.error);
      } else {
        setIsOpen(false);
        setShowArchiveConfirm(false);
        router.refresh();
      }
    });
  };

  const handleRestore = () => {
    startTransition(async () => {
      const result = await restoreInvoiceAction(invoice.id);
      if (result.error) {
        alert(result.error);
      } else {
        setIsOpen(false);
        router.refresh();
      }
    });
  };

  // If no actions available, don't show menu
  if (!canLock && !canCreateCreditNote && invoice.is_active) {
    return null;
  }

  const hasActions = canLock || canCreateCreditNote || !isViewingOldVersion;

  if (!hasActions) {
    return null;
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        type="button"
      >
        <svg
          className="h-5 w-5 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"
          />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-10">
          <div className="py-1" role="menu">
            {showLockConfirm ? (
              <div className="px-4 py-3 border-b border-gray-100">
                <p className="text-sm text-gray-700 mb-2">
                  Lock this invoice?
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={handleLock}
                    disabled={isPending}
                    className="flex-1 px-3 py-1.5 text-xs font-medium text-green-700 bg-green-50 hover:bg-green-100 rounded border border-green-300 disabled:opacity-50"
                  >
                    {isPending ? "Locking..." : "Confirm"}
                  </button>
                  <button
                    onClick={() => {
                      setShowLockConfirm(false);
                      setIsOpen(false);
                    }}
                    disabled={isPending}
                    className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 rounded border border-gray-300 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : showArchiveConfirm ? (
              <div className="px-4 py-3 border-b border-gray-100">
                <p className="text-sm text-gray-700 mb-2">
                  Archive this invoice?
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={handleArchive}
                    disabled={isPending}
                    className="flex-1 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded border border-red-300 disabled:opacity-50"
                  >
                    {isPending ? "Archiving..." : "Confirm"}
                  </button>
                  <button
                    onClick={() => {
                      setShowArchiveConfirm(false);
                      setIsOpen(false);
                    }}
                    disabled={isPending}
                    className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 rounded border border-gray-300 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                {canLock && (
                  <button
                    onClick={() => setShowLockConfirm(true)}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                    role="menuitem"
                  >
                    <svg
                      className="h-4 w-4 text-green-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                      />
                    </svg>
                    <span>Lock Invoice</span>
                  </button>
                )}
                {canCreateCreditNote && (
                  <button
                    onClick={handleCreateCreditNote}
                    disabled={isPending}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2 disabled:opacity-50"
                    role="menuitem"
                  >
                    <svg
                      className="h-4 w-4 text-purple-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                    <span>
                      {isPending ? "Creating..." : "Create Credit Note"}
                    </span>
                  </button>
                )}
                {!isViewingOldVersion && (
                  <>
                    {invoice.is_active ? (
                      <button
                        onClick={() => setShowArchiveConfirm(true)}
                        className="w-full text-left px-4 py-2 text-sm text-red-700 hover:bg-red-50 flex items-center gap-2"
                        role="menuitem"
                      >
                        <svg
                          className="h-4 w-4 text-red-600"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
                          />
                        </svg>
                        <span>Archive Invoice</span>
                      </button>
                    ) : (
                      <button
                        onClick={handleRestore}
                        disabled={isPending}
                        className="w-full text-left px-4 py-2 text-sm text-green-700 hover:bg-green-50 flex items-center gap-2 disabled:opacity-50"
                        role="menuitem"
                      >
                        <svg
                          className="h-4 w-4 text-green-600"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                          />
                        </svg>
                        <span>
                          {isPending ? "Restoring..." : "Restore Invoice"}
                        </span>
                      </button>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}


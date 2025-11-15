"use client";

import { useRouter, useSearchParams } from "next/navigation";
import type { InvoiceArchivedMode } from "@/lib/utils/filters";

const MODES: Array<{ value: InvoiceArchivedMode; label: string }> = [
  { value: "active", label: "Active" },
  { value: "archived", label: "Archived" },
  { value: "all", label: "All" },
];

interface InvoiceArchivedToggleProps {
  archivedMode: InvoiceArchivedMode;
}

export function InvoiceArchivedToggle({
  archivedMode,
}: InvoiceArchivedToggleProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function setMode(mode: InvoiceArchivedMode) {
    const params = new URLSearchParams(searchParams.toString());
    
    // Remove archived param if setting to 'active' (default)
    if (mode === "active") {
      params.delete("archived");
    } else {
      params.set("archived", mode);
    }

    router.push(`/invoices?${params.toString()}`);
  }

  return (
    <div className="inline-flex rounded-lg border border-gray-300 bg-white p-1 text-xs shadow-sm">
      {MODES.map((m) => (
        <button
          key={m.value}
          type="button"
          onClick={() => setMode(m.value)}
          className={[
            "px-3 py-1.5 rounded-md text-sm font-medium transition-colors",
            archivedMode === m.value
              ? "bg-indigo-600 text-white shadow-sm"
              : "text-gray-700 hover:bg-gray-50",
          ].join(" ")}
        >
          {m.label}
        </button>
      ))}
    </div>
  );
}


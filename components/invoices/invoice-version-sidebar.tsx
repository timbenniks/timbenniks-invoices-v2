"use client";

import { useRouter, useSearchParams } from "next/navigation";
import type { InvoiceVersion } from "@/lib/types/database";
import { formatCurrency } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";
import { Panel, Badge } from "@/components/ui";

interface InvoiceVersionSidebarProps {
  invoiceId: string;
  versions: InvoiceVersion[];
  currentVersionNumber: number;
  selectedVersionNumber?: number;
}


function getReasonLabel(reason: string | null): string {
  switch (reason) {
    case "created":
      return "Created";
    case "updated":
      return "Updated";
    case "status_changed":
      return "Status Changed";
    case "deleted":
      return "Archived";
    case "restored":
      return "Restored";
    default:
      return "Unknown";
  }
}

export function InvoiceVersionSidebar({
  invoiceId,
  versions,
  currentVersionNumber,
  selectedVersionNumber,
}: InvoiceVersionSidebarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleVersionClick = (versionNumber: number) => {
    const params = new URLSearchParams(searchParams.toString());
    if (versionNumber === currentVersionNumber) {
      // If clicking current version, remove version param
      params.delete("version");
    } else {
      params.set("version", versionNumber.toString());
    }
    const queryString = params.toString();
    router.push(`/invoices/${invoiceId}${queryString ? `?${queryString}` : ""}`);
  };

  if (versions.length === 0) {
    return null;
  }

  const currentVersion = versions.find(v => v.version_number === currentVersionNumber) || versions[0]

  const preview = (
    <div className="text-xs text-gray-500">
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-900">
            v{currentVersion.version_number}
            {currentVersion.version_number === currentVersionNumber && (
              <span className="ml-2 text-xs text-gray-500">(current)</span>
            )}
          </span>
          <span className="text-xs text-gray-400">
            {formatDate(currentVersion.created_at)}
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <Badge variant="status" status={currentVersion.status_at_version ?? undefined}>
            {currentVersion.status_at_version ?? "Unknown"}
          </Badge>
          {currentVersion.total_at_version !== null && (
            <span className="font-numeric tabular-nums">
              {formatCurrency(Number(currentVersion.total_at_version), "EUR")}
            </span>
          )}
        </div>
        {versions.length > 1 && (
          <div className="text-xs text-gray-400">
            +{versions.length - 1} more {versions.length === 2 ? 'version' : 'versions'}
          </div>
        )}
      </div>
    </div>
  )

  return (
    <Panel
      title="Version history"
      defaultExpanded={false}
      preview={preview}
    >
      <ul className="space-y-2">
        {versions.map((version) => {
          const isSelected = selectedVersionNumber === version.version_number;
          const isCurrent = version.version_number === currentVersionNumber;

          return (
            <li key={version.id}>
              <button
                onClick={() => handleVersionClick(version.version_number)}
                className={`w-full text-left rounded-lg p-3 transition-colors ${
                  isSelected
                    ? "bg-indigo-50 border-2 border-indigo-500"
                    : isCurrent
                    ? "bg-gray-50 border border-gray-200 hover:bg-gray-100"
                    : "border border-gray-200 hover:bg-gray-50"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-gray-900">
                    v{version.version_number}
                    {isCurrent && (
                      <span className="ml-2 text-xs text-gray-500">
                        (current)
                      </span>
                    )}
                  </span>
                  <span className="text-xs text-gray-400">
                    {formatDate(version.created_at)}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                  <Badge variant="status" status={version.status_at_version ?? undefined}>
                    {version.status_at_version ?? "Unknown"}
                  </Badge>
                  {version.total_at_version !== null && (
                    <span className="font-numeric tabular-nums">
                      {formatCurrency(
                        Number(version.total_at_version),
                        "EUR"
                      )}
                    </span>
                  )}
                </div>
                {version.reason && (
                  <div className="text-xs text-gray-400">
                    {getReasonLabel(version.reason)}
                  </div>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}


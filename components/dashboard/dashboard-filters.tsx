"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";

export interface DashboardFilters {
  year: string | null;
  quarter: string | null;
}

interface DashboardFiltersProps {
  availableYears: number[];
}

export default function DashboardFilters({ availableYears }: DashboardFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [year, setYear] = useState<string>(searchParams.get("year") || "");
  const [quarter, setQuarter] = useState<string>(searchParams.get("quarter") || "");

  const quarters = [
    { value: "", label: "All Quarters" },
    { value: "Q1", label: "Q1 (Jan-Mar)" },
    { value: "Q2", label: "Q2 (Apr-Jun)" },
    { value: "Q3", label: "Q3 (Jul-Sep)" },
    { value: "Q4", label: "Q4 (Oct-Dec)" },
  ];

  useEffect(() => {
    const params = new URLSearchParams();
    if (year) params.set("year", year);
    if (quarter) params.set("quarter", quarter);

    // Update URL without causing a full page reload
    const newUrl = params.toString() ? `/?${params.toString()}` : "/";
    router.replace(newUrl, { scroll: false });
  }, [year, quarter, router]);

  const handleReset = () => {
    setYear("");
    setQuarter("");
  };

  return (
    <div className="bg-white shadow-sm rounded-lg overflow-hidden p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-sm font-medium text-gray-900 mb-1">
            Filter by Payment Date
          </h3>
          <p className="text-xs text-gray-500">
            Filter revenue based on when invoices were paid (for tax reporting)
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
          <div className="flex gap-3">
            <div>
              <label
                htmlFor="filter-year"
                className="block text-xs font-medium text-gray-700 mb-1"
              >
                Year
              </label>
              <select
                id="filter-year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="">All Years</option>
                {availableYears.map((y) => (
                  <option key={y} value={y.toString()}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="filter-quarter"
                className="block text-xs font-medium text-gray-700 mb-1"
              >
                Quarter
              </label>
              <select
                id="filter-quarter"
                value={quarter}
                onChange={(e) => setQuarter(e.target.value)}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                disabled={!year}
              >
                {quarters.map((q) => (
                  <option key={q.value} value={q.value}>
                    {q.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {(year || quarter) && (
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1 opacity-0">
                &nbsp;
              </label>
              <button
                onClick={handleReset}
                className="px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 whitespace-nowrap"
              >
                Reset
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


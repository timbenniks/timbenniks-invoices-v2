"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import type { InvoiceListFilter } from "@/lib/utils/filters";
import type { InvoiceFacetCounts } from "@/lib/db/invoices";

interface InvoiceFiltersProps {
  currentFilter: InvoiceListFilter;
  facetCounts: InvoiceFacetCounts;
}

export default function InvoiceFilters({
  currentFilter,
  facetCounts,
}: InvoiceFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Initialize state from URL params
  const [selectedYears, setSelectedYears] = useState<number[]>(
    currentFilter.year || []
  );
  const [selectedQuarters, setSelectedQuarters] = useState<
    ("Q1" | "Q2" | "Q3" | "Q4")[]
  >(currentFilter.quarter || []);
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>(
    currentFilter.customerId || []
  );
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>(
    currentFilter.status || []
  );
  const [selectedCurrencies, setSelectedCurrencies] = useState<string[]>(
    currentFilter.currency || []
  );
  const [search, setSearch] = useState<string>(currentFilter.search || "");

  // Track expanded state for each filter section
  const [expandedSections, setExpandedSections] = useState<{
    [key: string]: boolean;
  }>({});

  // Track if we're updating URL to prevent loops
  const isUpdatingRef = useRef(false);

  // Sync state from currentFilter prop when it changes (e.g., when tags change)
  useEffect(() => {
    if (isUpdatingRef.current) {
      isUpdatingRef.current = false;
      return;
    }

    // Sync from currentFilter prop (which comes from server-side parsed URL params)
    const newYears = currentFilter.year || [];
    const newQuarters = currentFilter.quarter || [];
    const newCustomerIds = currentFilter.customerId || [];
    const newStatuses = currentFilter.status || [];
    const newCurrencies = currentFilter.currency || [];
    const newSearch = currentFilter.search || "";

    // Only update state if values differ from current state
    if (JSON.stringify(newYears.sort()) !== JSON.stringify(selectedYears.sort())) {
      setSelectedYears(newYears);
    }
    if (JSON.stringify(newQuarters.sort()) !== JSON.stringify(selectedQuarters.sort())) {
      setSelectedQuarters(newQuarters);
    }
    if (JSON.stringify(newCustomerIds.sort()) !== JSON.stringify(selectedCustomerIds.sort())) {
      setSelectedCustomerIds(newCustomerIds);
    }
    if (JSON.stringify(newStatuses.sort()) !== JSON.stringify(selectedStatuses.sort())) {
      setSelectedStatuses(newStatuses);
    }
    if (JSON.stringify(newCurrencies.sort()) !== JSON.stringify(selectedCurrencies.sort())) {
      setSelectedCurrencies(newCurrencies);
    }
    if (newSearch !== search) {
      setSearch(newSearch);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentFilter]);

  // Update URL when filters change (but not when URL changes externally)
  useEffect(() => {
    const params = new URLSearchParams();
    
    // Preserve archived param if present
    const archivedParam = searchParams.get("archived");
    if (archivedParam) {
      params.set("archived", archivedParam);
    }
    
    selectedYears.forEach((y) => params.append("year", y.toString()));
    selectedQuarters.forEach((q) => params.append("quarter", q));
    selectedCustomerIds.forEach((id) => params.append("customerId", id));
    selectedStatuses.forEach((s) => params.append("status", s));
    selectedCurrencies.forEach((c) => params.append("currency", c));
    
    if (search.trim()) params.set("search", search.trim());

    // Build current URL from searchParams to compare
    const currentParams = new URLSearchParams(searchParams.toString());
    const currentUrl = currentParams.toString();
    const newUrl = params.toString();

    // Only update if different
    if (currentUrl !== newUrl) {
      isUpdatingRef.current = true;
      const finalUrl = newUrl ? `/invoices?${newUrl}` : "/invoices";
      router.replace(finalUrl, { scroll: false });
    }
  }, [
    selectedYears,
    selectedQuarters,
    selectedCustomerIds,
    selectedStatuses,
    selectedCurrencies,
    search,
    router,
    searchParams,
  ]);

  const handleReset = () => {
    setSelectedYears([]);
    setSelectedQuarters([]);
    setSelectedCustomerIds([]);
    setSelectedStatuses([]);
    setSelectedCurrencies([]);
    setSearch("");
  };

  const hasActiveFilters =
    selectedYears.length > 0 ||
    selectedQuarters.length > 0 ||
    selectedCustomerIds.length > 0 ||
    selectedStatuses.length > 0 ||
    selectedCurrencies.length > 0 ||
    search.trim().length > 0;

  const toggleYear = (year: number) => {
    setSelectedYears((prev) => {
      const newYears = prev.includes(year)
        ? prev.filter((y) => y !== year)
        : [...prev, year];
      // Clear quarters if no years selected
      if (newYears.length === 0) {
        setSelectedQuarters([]);
      }
      return newYears;
    });
  };

  const toggleQuarter = (quarter: "Q1" | "Q2" | "Q3" | "Q4") => {
    setSelectedQuarters((prev) =>
      prev.includes(quarter)
        ? prev.filter((q) => q !== quarter)
        : [...prev, quarter]
    );
  };

  const toggleCustomer = (customerId: string) => {
    setSelectedCustomerIds((prev) =>
      prev.includes(customerId)
        ? prev.filter((id) => id !== customerId)
        : [...prev, customerId]
    );
  };

  const toggleStatus = (status: string) => {
    setSelectedStatuses((prev) =>
      prev.includes(status)
        ? prev.filter((s) => s !== status)
        : [...prev, status]
    );
  };

  const toggleCurrency = (currency: string) => {
    setSelectedCurrencies((prev) =>
      prev.includes(currency)
        ? prev.filter((c) => c !== currency)
        : [...prev, currency]
    );
  };

  const toggleSection = (sectionKey: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionKey]: !prev[sectionKey],
    }));
  };

  const FilterSection = ({
    title,
    sectionKey,
    items,
    renderItem,
    maxVisible = 5,
  }: {
    title: string;
    sectionKey: string;
    items: any[];
    renderItem: (item: any, index: number) => React.ReactNode;
    maxVisible?: number;
  }) => {
    const isExpanded = expandedSections[sectionKey] || false;
    const visibleItems = isExpanded ? items : items.slice(0, maxVisible);
    const hasMore = items.length > maxVisible;

    return (
      <div className="border-t border-gray-200 pt-3 mt-3">
        <h3 className="text-sm font-medium text-gray-900 mb-2">{title}</h3>
        <div className="space-y-1.5">
          {visibleItems.map((item, index) => renderItem(item, index))}
          {hasMore && (
            <button
              onClick={() => toggleSection(sectionKey)}
              className="w-full text-left text-xs text-indigo-600 hover:text-indigo-800 font-medium py-1 px-2 rounded hover:bg-gray-50"
            >
              {isExpanded ? (
                <>
                  <span>Show less</span>
                  <svg
                    className="inline-block ml-1 h-3 w-3"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 15l7-7 7 7"
                    />
                  </svg>
                </>
              ) : (
                <>
                  <span>Show {items.length - maxVisible} more</span>
                  <svg
                    className="inline-block ml-1 h-3 w-3"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    );
  };

  const CheckboxOption = ({
    id,
    label,
    count,
    checked,
    onChange,
    disabled = false,
  }: {
    id: string;
    label: string;
    count: number;
    checked: boolean;
    onChange: () => void;
    disabled?: boolean;
  }) => (
    <label
      className={`flex items-center justify-between py-1 px-2 rounded hover:bg-gray-50 cursor-pointer ${
        disabled ? "opacity-50 cursor-not-allowed" : ""
      }`}
    >
      <div className="flex items-center">
        <input
          type="checkbox"
          id={id}
          checked={checked}
          onChange={onChange}
          disabled={disabled}
          className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded disabled:opacity-50"
        />
        <span className="ml-2 text-sm text-gray-700">{label}</span>
      </div>
      <span
        className={`text-xs ${
          disabled ? "text-gray-400" : "text-gray-500"
        }`}
      >
        {count}
      </span>
    </label>
  );

  return (
    <div className="bg-white shadow-sm rounded-lg overflow-hidden h-fit sticky top-4">
      <div className="p-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-900">Filters</h3>
          {hasActiveFilters && (
            <button
              onClick={handleReset}
              className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
            >
              Clear all
            </button>
          )}
        </div>

        {/* Search */}
        <div className="mb-4">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoices..."
            className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>

        <div>
          {/* Year */}
          <FilterSection
            title="Year"
            sectionKey="year"
            items={facetCounts.years}
            renderItem={({ year, count }) => (
              <CheckboxOption
                key={year}
                id={`year-${year}`}
                label={year.toString()}
                count={count}
                checked={selectedYears.includes(year)}
                onChange={() => toggleYear(year)}
                disabled={count === 0}
              />
            )}
          />

          {/* Quarter - only show if year is selected */}
          {selectedYears.length > 0 && (
            <FilterSection
              title="Quarter"
              sectionKey="quarter"
              items={facetCounts.quarters}
              renderItem={({ quarter, count }) => (
                <CheckboxOption
                  key={quarter}
                  id={`quarter-${quarter}`}
                  label={quarter}
                  count={count}
                  checked={selectedQuarters.includes(quarter)}
                  onChange={() => toggleQuarter(quarter)}
                  disabled={count === 0}
                />
              )}
            />
          )}

          {/* Status */}
          <FilterSection
            title="Status"
            sectionKey="status"
            items={facetCounts.statuses}
            renderItem={({ status, count }) => (
              <CheckboxOption
                key={status}
                id={`status-${status}`}
                label={status.charAt(0).toUpperCase() + status.slice(1)}
                count={count}
                checked={selectedStatuses.includes(status)}
                onChange={() => toggleStatus(status)}
                disabled={count === 0}
              />
            )}
          />

          {/* Currency */}
          <FilterSection
            title="Currency"
            sectionKey="currency"
            items={facetCounts.currencies}
            renderItem={({ currency, count }) => (
              <CheckboxOption
                key={currency}
                id={`currency-${currency}`}
                label={currency}
                count={count}
                checked={selectedCurrencies.includes(currency)}
                onChange={() => toggleCurrency(currency)}
                disabled={count === 0}
              />
            )}
          />

          {/* Customer */}
          <FilterSection
            title="Customer"
            sectionKey="customer"
            items={facetCounts.customers}
            renderItem={({ customerId, customerName, count }) => (
              <CheckboxOption
                key={customerId}
                id={`customer-${customerId}`}
                label={customerName}
                count={count}
                checked={selectedCustomerIds.includes(customerId)}
                onChange={() => toggleCustomer(customerId)}
                disabled={count === 0}
              />
            )}
          />
        </div>
      </div>
    </div>
  );
}

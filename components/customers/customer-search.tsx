"use client";

import { useState, useMemo } from "react";
import type { Customer } from "@/lib/types/database";

interface CustomerSearchProps {
  customers: Customer[];
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

function formatAddress(customer: {
  street1: string | null;
  street2: string | null;
  city: string | null;
  state: string | null;
  zipcode: string | null;
  country: string | null;
}): string {
  const parts = [
    customer.street1,
    customer.street2,
    customer.city,
    customer.state,
    customer.zipcode,
    customer.country,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : "—";
}

export default function CustomerSearch({
  customers,
  searchQuery,
  onSearchChange,
}: CustomerSearchProps) {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);

  // Filter customers based on search query
  const filteredCustomers = useMemo(() => {
    if (!searchQuery.trim()) {
      return customers;
    }

    const query = searchQuery.toLowerCase().trim();
    return customers.filter((customer) => {
      const name = customer.name?.toLowerCase() || "";
      const billingName = customer.billing_name?.toLowerCase() || "";
      const tag = customer.tag?.toLowerCase() || "";
      const address = formatAddress(customer).toLowerCase();

      return (
        name.includes(query) ||
        billingName.includes(query) ||
        tag.includes(query) ||
        address.includes(query)
      );
    });
  }, [customers, searchQuery]);

  // Get suggestions for autocomplete (first 5 matches)
  const suggestions = useMemo(() => {
    if (!searchQuery.trim() || searchQuery.length < 2) {
      return [];
    }
    return filteredCustomers.slice(0, 5);
  }, [filteredCustomers, searchQuery]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onSearchChange(e.target.value);
    setShowSuggestions(true);
    setSelectedIndex(-1);
  };

  const handleSelectSuggestion = (customer: Customer) => {
    onSearchChange(customer.name);
    setShowSuggestions(false);
    // Scroll to the customer in the table
    setTimeout(() => {
      const element = document.getElementById(`customer-${customer.id}`);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
        // Highlight briefly
        element.classList.add("bg-yellow-50");
        setTimeout(() => {
          element.classList.remove("bg-yellow-50");
        }, 2000);
      }
    }, 100);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions || suggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev < suggestions.length - 1 ? prev + 1 : prev
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === "Enter" && selectedIndex >= 0) {
      e.preventDefault();
      handleSelectSuggestion(suggestions[selectedIndex]);
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
    }
  };

  const handleBlur = () => {
    // Delay hiding suggestions to allow clicks
    setTimeout(() => {
      setShowSuggestions(false);
    }, 200);
  };

  return (
    <div className="mb-6">
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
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
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => setShowSuggestions(searchQuery.length >= 2)}
          onBlur={handleBlur}
          placeholder="Search customers by name, billing name, tag, or address..."
          className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => {
              onSearchChange("");
              setShowSuggestions(false);
            }}
            className="absolute inset-y-0 right-0 pr-3 flex items-center"
          >
            <svg
              className="h-5 w-5 text-gray-400 hover:text-gray-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        )}
      </div>

      {/* Autocomplete Suggestions */}
      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
          {suggestions.map((customer, index) => (
            <button
              key={customer.id}
              type="button"
              onClick={() => handleSelectSuggestion(customer)}
              className={`w-full text-left px-4 py-2 text-sm hover:bg-indigo-50 focus:bg-indigo-50 focus:outline-none ${
                index === selectedIndex
                  ? "bg-indigo-50 text-indigo-900"
                  : "text-gray-900"
              }`}
            >
              <div className="font-medium">{customer.name}</div>
              {customer.billing_name && (
                <div className="text-xs text-gray-500">
                  {customer.billing_name}
                </div>
              )}
              {customer.tag && (
                <div className="text-xs text-gray-500 mt-1">
                  Tag: {customer.tag}
                </div>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Results count */}
      {searchQuery && (
        <p className="mt-2 text-sm text-gray-500">
          {filteredCustomers.length === customers.length
            ? `Showing all ${customers.length} customers`
            : `Found ${filteredCustomers.length} of ${customers.length} customers`}
        </p>
      )}
    </div>
  );
}

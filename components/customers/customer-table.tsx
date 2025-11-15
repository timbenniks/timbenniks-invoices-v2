"use client";

import { useMemo } from "react";
import Link from "next/link";
import type { Customer } from "@/lib/types/database";

interface CustomerTableProps {
  customers: Customer[];
  searchQuery: string;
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

export default function CustomerTable({
  customers,
  searchQuery,
}: CustomerTableProps) {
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

  if (filteredCustomers.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-12 text-center">
        <p className="text-gray-500 text-lg">
          {searchQuery
            ? `No customers found matching "${searchQuery}"`
            : "No customers yet. Create your first customer to get started."}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white shadow-sm rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Name
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Billing Name
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Address
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Tag
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredCustomers.map((customer) => (
              <tr
                key={customer.id}
                id={`customer-${customer.id}`}
                className="hover:bg-gray-50 transition-colors"
              >
                <td className="px-6 py-4 whitespace-nowrap">
                  <Link
                    href={`/customers/${customer.id}`}
                    className="text-sm font-medium text-indigo-600 hover:text-indigo-900 demo-blur"
                  >
                    {customer.name}
                  </Link>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 demo-blur">
                  {customer.billing_name || "—"}
                </td>
                <td className="px-6 py-4 text-sm text-gray-500 demo-blur">
                  {formatAddress(customer)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {customer.tag ? (
                    <span className="inline-flex px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded">
                      {customer.tag}
                    </span>
                  ) : (
                    <span className="text-sm text-gray-400">—</span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <Link
                    href={`/customers/${customer.id}`}
                    className="text-indigo-600 hover:text-indigo-900 mr-4"
                  >
                    View
                  </Link>
                  <Link
                    href={`/customers/${customer.id}/edit`}
                    className="text-indigo-600 hover:text-indigo-900"
                  >
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}


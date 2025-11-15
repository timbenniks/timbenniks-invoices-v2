"use client";

import { useState } from "react";
import type { Customer } from "@/lib/types/database";
import CustomerSearch from "./customer-search";
import CustomerTable from "./customer-table";

interface CustomersPageClientProps {
  customers: Customer[];
}

export default function CustomersPageClient({
  customers,
}: CustomersPageClientProps) {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <>
      <div className="relative">
        <CustomerSearch
          customers={customers}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />
      </div>
      <CustomerTable customers={customers} searchQuery={searchQuery} />
    </>
  );
}


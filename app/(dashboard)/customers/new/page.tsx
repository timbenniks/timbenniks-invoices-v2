import { redirect } from "next/navigation";
import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import CustomerForm from "@/components/customers/customer-form";

export default async function NewCustomerPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div>
      {/* Header with back button */}
      <div className="mb-6">
        <Link
          href="/customers"
          className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 mb-4"
        >
          <svg
            className="mr-2 h-4 w-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
          Back to Customers
        </Link>
        <h1 className="text-3xl font-bold text-gray-900">Create New Customer</h1>
        <p className="mt-1 text-sm text-gray-500">
          Add a new customer to your database
        </p>
      </div>

      {/* Customer Form */}
      <CustomerForm mode="create" />
    </div>
  );
}


import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCustomerById } from "@/lib/db/customers";
import CustomerForm from "@/components/customers/customer-form";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditCustomerPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  let customer;
  try {
    customer = await getCustomerById(id);
  } catch (error) {
    notFound();
  }

  return (
    <div>
      {/* Header with back button */}
      <div className="mb-6">
        <Link
          href={`/customers/${id}`}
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
          Back to Customer
        </Link>
        <h1 className="text-3xl font-bold text-gray-900">
          Edit Customer: {customer.name}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Update customer information
        </p>
      </div>

      {/* Customer Form */}
      <CustomerForm customer={customer} mode="edit" />
    </div>
  );
}


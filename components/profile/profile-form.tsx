"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateProfileAction } from "@/app/(dashboard)/settings/profile/actions";
import type { Profile } from "@/lib/types/database";
import type { ProfileCompleteness } from "@/lib/utils/profile";

interface ProfileFormProps {
  profile: Profile;
  completeness: ProfileCompleteness;
}

export default function ProfileForm({
  profile,
  completeness,
}: ProfileFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await updateProfileAction(formData);
      if (result.error) {
        setError(result.error);
      } else {
        setSuccess(true);
        // Refresh the page to show updated data
        router.refresh();
        // Clear success message after 3 seconds
        setTimeout(() => setSuccess(false), 3000);
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Completeness Indicator */}
      {!completeness.isComplete && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-start">
            <svg
              className="h-5 w-5 text-yellow-600 mt-0.5 mr-3"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <div className="flex-1">
              <h3 className="text-sm font-medium text-yellow-800">
                Profile Incomplete
              </h3>
              <p className="mt-1 text-sm text-yellow-700">
                Missing {completeness.missingFields.length} field
                {completeness.missingFields.length !== 1 ? "s" : ""}:{" "}
                {completeness.missingFields.join(", ")}
              </p>
            </div>
          </div>
        </div>
      )}

      {completeness.isComplete && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center">
            <svg
              className="h-5 w-5 text-green-600 mr-3"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <p className="text-sm font-medium text-green-800">
              Profile is complete
            </p>
          </div>
        </div>
      )}

      {/* Success/Error Messages */}
      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <p className="text-sm font-medium text-green-800">
            Profile updated successfully!
          </p>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-sm font-medium text-red-800">{error}</p>
        </div>
      )}

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white shadow-sm rounded-lg overflow-hidden"
      >
        <div className="px-6 py-5 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Identity</h3>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div>
            <label
              htmlFor="display_name"
              className="block text-sm font-medium text-gray-700"
            >
              Display Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="display_name"
              name="display_name"
              defaultValue={profile.display_name || ""}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="business_name"
              className="block text-sm font-medium text-gray-700"
            >
              Business Name
            </label>
            <input
              type="text"
              id="business_name"
              name="business_name"
              defaultValue={profile.business_name || ""}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            />
          </div>
        </div>

        <div className="px-6 py-5 border-t border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Address</h3>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div>
            <label
              htmlFor="address_line1"
              className="block text-sm font-medium text-gray-700"
            >
              Address Line 1 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="address_line1"
              name="address_line1"
              defaultValue={profile.address_line1 || ""}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="address_line2"
              className="block text-sm font-medium text-gray-700"
            >
              Address Line 2
            </label>
            <input
              type="text"
              id="address_line2"
              name="address_line2"
              defaultValue={profile.address_line2 || ""}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="postal_code"
                className="block text-sm font-medium text-gray-700"
              >
                Postal Code <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="postal_code"
                name="postal_code"
                defaultValue={profile.postal_code || ""}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="city"
                className="block text-sm font-medium text-gray-700"
              >
                City <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="city"
                name="city"
                defaultValue={profile.city || ""}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="country"
                className="block text-sm font-medium text-gray-700"
              >
                Country <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="country"
                name="country"
                defaultValue={profile.country || ""}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              />
            </div>
          </div>
        </div>

        <div className="px-6 py-5 border-t border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Contact</h3>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-gray-700"
            >
              Email <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              id="email"
              name="email"
              defaultValue={profile.email || ""}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="phone"
              className="block text-sm font-medium text-gray-700"
            >
              Phone
            </label>
            <input
              type="tel"
              id="phone"
              name="phone"
              defaultValue={profile.phone || ""}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            />
          </div>
        </div>

        <div className="px-6 py-5 border-t border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Legal</h3>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div>
            <label
              htmlFor="siret"
              className="block text-sm font-medium text-gray-700"
            >
              SIRET <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="siret"
              name="siret"
              defaultValue={profile.siret || ""}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="vat_number"
              className="block text-sm font-medium text-gray-700"
            >
              VAT Number
            </label>
            <input
              type="text"
              id="vat_number"
              name="vat_number"
              defaultValue={profile.vat_number || ""}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="vat_note"
              className="block text-sm font-medium text-gray-700"
            >
              VAT Note
            </label>
            <textarea
              id="vat_note"
              name="vat_note"
              rows={3}
              defaultValue={profile.vat_note || ""}
              placeholder="e.g., *TVA non-applicable, article 293B du CGI"
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            />
          </div>
        </div>

        <div className="px-6 py-5 border-t border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Branding</h3>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div>
            <label
              htmlFor="avatar_url"
              className="block text-sm font-medium text-gray-700"
            >
              Avatar/Logo URL
            </label>
            <input
              type="url"
              id="avatar_url"
              name="avatar_url"
              defaultValue={profile.avatar_url || ""}
              placeholder="https://example.com/logo.png"
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="default_currency"
              className="block text-sm font-medium text-gray-700"
            >
              Default Currency
            </label>
            <select
              id="default_currency"
              name="default_currency"
              defaultValue={profile.default_currency || "EUR"}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            >
              <option value="EUR">EUR</option>
              <option value="USD">USD</option>
              <option value="GBP">GBP</option>
              <option value="CAD">CAD</option>
            </select>
          </div>
        </div>

        <div className="px-6 py-5 border-t border-gray-200 bg-gray-50">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPending ? "Saving..." : "Save Profile"}
          </button>
        </div>
      </form>
    </div>
  );
}

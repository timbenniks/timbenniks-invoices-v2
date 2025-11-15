"use client";

import { useState, useTransition } from "react";
import { createCustomerAction } from "@/app/(dashboard)/customers/new/actions";
import { Alert, FormField, Input, Button } from "@/components/ui";

interface CreateCustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (customerId: string) => void;
}

export default function CreateCustomerModal({
  isOpen,
  onClose,
  onSuccess,
}: CreateCustomerModalProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [billingName, setBillingName] = useState("");
  const [street1, setStreet1] = useState("");
  const [street2, setStreet2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [zipcode, setZipcode] = useState("");
  const [country, setCountry] = useState("");
  const [tag, setTag] = useState("");
  const [notes, setNotes] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Customer name is required");
      return;
    }

    startTransition(async () => {
      const formData = new FormData();
      formData.append("name", name.trim());
      if (billingName.trim()) formData.append("billing_name", billingName.trim());
      if (street1.trim()) formData.append("street1", street1.trim());
      if (street2.trim()) formData.append("street2", street2.trim());
      if (city.trim()) formData.append("city", city.trim());
      if (state.trim()) formData.append("state", state.trim());
      if (zipcode.trim()) formData.append("zipcode", zipcode.trim());
      if (country.trim()) formData.append("country", country.trim());
      if (tag.trim()) formData.append("tag", tag.trim());
      if (notes.trim()) formData.append("notes", notes.trim());

      const result = await createCustomerAction(formData);

      if (result.error) {
        setError(result.error);
      } else if (result.success && result.customerId) {
        // Reset form
        setName("");
        setBillingName("");
        setStreet1("");
        setStreet2("");
        setCity("");
        setState("");
        setZipcode("");
        setCountry("");
        setTag("");
        setNotes("");
        setError(null);
        onSuccess(result.customerId);
        onClose();
      }
    });
  };

  const handleClose = () => {
    if (!isPending) {
      setName("");
      setBillingName("");
      setStreet1("");
      setStreet2("");
      setCity("");
      setState("");
      setZipcode("");
      setCountry("");
      setTag("");
      setNotes("");
      setError(null);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto"
      aria-labelledby="modal-title"
      role="dialog"
      aria-modal="true"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
        onClick={handleClose}
      ></div>

      {/* Modal */}
      <div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
        <div className="relative transform overflow-hidden rounded-lg bg-white text-left shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-2xl">
          {/* Header */}
          <div className="bg-white px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3
                className="text-lg font-medium text-gray-900"
                id="modal-title"
              >
                Create New Customer
              </h3>
              <button
                type="button"
                onClick={handleClose}
                disabled={isPending}
                className="text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
              >
                <span className="sr-only">Close</span>
                <svg
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            <div className="bg-white px-6 py-4 max-h-[60vh] overflow-y-auto">
              {error && (
                <div className="mb-4">
                  <Alert variant="error">{error}</Alert>
                </div>
              )}

              <div className="space-y-4">
                <FormField label="Name" required>
                  <Input
                    id="modal_customer_name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    placeholder="Customer name"
                  />
                </FormField>

                {/* Billing Name */}
                <div>
                  <label
                    htmlFor="modal_billing_name"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Billing Name
                  </label>
                  <input
                    id="modal_billing_name"
                    type="text"
                    value={billingName}
                    onChange={(e) => setBillingName(e.target.value)}
                    className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    placeholder="Billing name"
                  />
                </div>

                {/* Address Line 1 */}
                <div>
                  <label
                    htmlFor="modal_street1"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Street Address
                  </label>
                  <input
                    id="modal_street1"
                    type="text"
                    value={street1}
                    onChange={(e) => setStreet1(e.target.value)}
                    className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    placeholder="Street address"
                  />
                </div>

                {/* Address Line 2 */}
                <div>
                  <label
                    htmlFor="modal_street2"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Address Line 2
                  </label>
                  <input
                    id="modal_street2"
                    type="text"
                    value={street2}
                    onChange={(e) => setStreet2(e.target.value)}
                    className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    placeholder="Apartment, suite, etc."
                  />
                </div>

                {/* City, State, Zipcode */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="modal_city"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      City
                    </label>
                    <input
                      id="modal_city"
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                      placeholder="City"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="modal_state"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      State/Province
                    </label>
                    <input
                      id="modal_state"
                      type="text"
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                      placeholder="State"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="modal_zipcode"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      ZIP/Postal Code
                    </label>
                    <input
                      id="modal_zipcode"
                      type="text"
                      value={zipcode}
                      onChange={(e) => setZipcode(e.target.value)}
                      className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                      placeholder="ZIP"
                    />
                  </div>
                </div>

                {/* Country */}
                <div>
                  <label
                    htmlFor="modal_country"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Country
                  </label>
                  <input
                    id="modal_country"
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    placeholder="Country"
                  />
                </div>

                {/* Tag */}
                <div>
                  <label
                    htmlFor="modal_tag"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Tag
                  </label>
                  <input
                    id="modal_tag"
                    type="text"
                    value={tag}
                    onChange={(e) => setTag(e.target.value)}
                    className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    placeholder="Tag (optional)"
                  />
                </div>

                {/* Notes */}
                <div>
                  <label
                    htmlFor="modal_notes"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Notes
                  </label>
                  <textarea
                    id="modal_notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    placeholder="Additional notes"
                  />
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
              <Button
                type="button"
                variant="secondary"
                onClick={handleClose}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isPending || !name.trim()}
                isLoading={isPending}
              >
                Create Customer
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}


"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createCustomerAction } from "@/app/(dashboard)/customers/new/actions";
import { updateCustomerAction } from "@/app/(dashboard)/customers/[id]/edit/actions";
import type { Customer } from "@/lib/types/database";
import { Card, CardHeader, CardContent, Alert, FormField, Input, Textarea, Button } from "@/components/ui";

interface CustomerFormProps {
  customer?: Customer;
  mode?: "create" | "edit";
}

export default function CustomerForm({
  customer,
  mode = "create",
}: CustomerFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Form state - initialize from customer if editing, otherwise empty
  const [name, setName] = useState(customer?.name || "");
  const [billingName, setBillingName] = useState(customer?.billing_name || "");
  const [street1, setStreet1] = useState(customer?.street1 || "");
  const [street2, setStreet2] = useState(customer?.street2 || "");
  const [city, setCity] = useState(customer?.city || "");
  const [state, setState] = useState(customer?.state || "");
  const [zipcode, setZipcode] = useState(customer?.zipcode || "");
  const [country, setCountry] = useState(customer?.country || "");
  const [tag, setTag] = useState(customer?.tag || "");
  const [notes, setNotes] = useState(customer?.notes || "");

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

      let result;
      if (mode === "edit" && customer?.id) {
        result = await updateCustomerAction(customer.id, formData);
      } else {
        result = await createCustomerAction(formData);
      }

      if (result?.error) {
        setError(result.error);
      } else if (result?.success && result.customerId) {
        router.push(`/customers/${result.customerId}`);
      }
    });
  };

  return (
    <Card>
      <CardHeader>
        <h2 className="text-lg font-medium text-gray-900">
          {mode === "edit" ? "Edit Customer Details" : "Customer Details"}
        </h2>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && <Alert variant="error">{error}</Alert>}

          <FormField label="Name" required>
            <Input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Customer name"
            />
          </FormField>

          <FormField label="Billing Name">
            <Input
              id="billing_name"
              type="text"
              value={billingName}
              onChange={(e) => setBillingName(e.target.value)}
              placeholder="Billing name"
            />
          </FormField>

          <FormField label="Street Address">
            <Input
              id="street1"
              type="text"
              value={street1}
              onChange={(e) => setStreet1(e.target.value)}
              placeholder="Street address"
            />
          </FormField>

          <FormField label="Address Line 2">
            <Input
              id="street2"
              type="text"
              value={street2}
              onChange={(e) => setStreet2(e.target.value)}
              placeholder="Apartment, suite, etc."
            />
          </FormField>

          {/* City, State, Zipcode */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="City">
              <Input
                id="city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City"
              />
            </FormField>
            <FormField label="State/Province">
              <Input
                id="state"
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="State"
              />
            </FormField>
            <FormField label="ZIP/Postal Code">
              <Input
                id="zipcode"
                type="text"
                value={zipcode}
                onChange={(e) => setZipcode(e.target.value)}
                placeholder="ZIP"
              />
            </FormField>
          </div>

          <FormField label="Country">
            <Input
              id="country"
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="Country"
            />
          </FormField>

          <FormField label="Tag">
            <Input
              id="tag"
              type="text"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              placeholder="Tag (optional)"
            />
          </FormField>

          <FormField label="Notes">
            <Textarea
              id="notes"
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Additional notes"
            />
          </FormField>

          {/* Submit Button */}
          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <Link
              href={mode === "edit" && customer ? `/customers/${customer.id}` : "/customers"}
            >
              <Button variant="secondary" type="button">
                Cancel
              </Button>
            </Link>
            <Button
              type="submit"
              disabled={isPending || !name.trim()}
              isLoading={isPending}
            >
              {mode === "edit" ? "Update Customer" : "Create Customer"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}


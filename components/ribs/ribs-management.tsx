"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createRibAction, updateRibAction, toggleRibActiveAction, deleteRibAction, setDefaultRibAction } from "@/app/(dashboard)/settings/ribs/actions";
import type { Rib } from "@/lib/types/database";
import { Button, Alert, Card, CardHeader, CardContent, FormField, Input, Textarea } from "@/components/ui";
import { formatDate } from "@/lib/utils/date";

interface RibsManagementProps {
  ribs: Rib[];
}

export default function RibsManagement({ ribs: initialRibs }: RibsManagementProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingRib, setEditingRib] = useState<Rib | null>(null);
  const [ribs, setRibs] = useState(initialRibs);

  const activeRibs = ribs.filter((r) => r.is_active);
  const inactiveRibs = ribs.filter((r) => !r.is_active);

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await createRibAction(formData);
      if (result.error) {
        setError(result.error);
      } else {
        setSuccess(true);
        setShowForm(false);
        router.refresh();
        setTimeout(() => setSuccess(false), 3000);
      }
    });
  };

  const handleUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingRib) return;

    setError(null);
    setSuccess(false);

    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await updateRibAction(editingRib.id, formData);
      if (result.error) {
        setError(result.error);
      } else {
        setSuccess(true);
        setEditingRib(null);
        router.refresh();
        setTimeout(() => setSuccess(false), 3000);
      }
    });
  };

  const handleToggleActive = async (rib: Rib) => {
    setError(null);
    startTransition(async () => {
      const result = await toggleRibActiveAction(rib.id, !rib.is_active);
      if (result.error) {
        setError(result.error);
      } else {
        router.refresh();
      }
    });
  };

  const handleDelete = async (rib: Rib) => {
    if (!confirm(`Are you sure you want to permanently delete "${rib.label}"? This action cannot be undone.`)) {
      return;
    }

    setError(null);
    startTransition(async () => {
      const result = await deleteRibAction(rib.id);
      if (result.error) {
        setError(result.error);
      } else {
        router.refresh();
      }
    });
  };

  const handleSetDefault = async (rib: Rib) => {
    setError(null);
    startTransition(async () => {
      const result = await setDefaultRibAction(rib.id);
      if (result.error) {
        setError(result.error);
      } else {
        router.refresh();
      }
    });
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingRib(null);
    setError(null);
  };

  return (
    <div className="space-y-6">
      {/* Success/Error Messages */}
      {success && (
        <Alert variant="success">
          {editingRib ? "RIB updated successfully" : "RIB created successfully"}
        </Alert>
      )}
      {error && <Alert variant="error">{error}</Alert>}

      {/* Active RIBs */}
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-4">Active Bank Accounts</h3>
        {activeRibs.length === 0 ? (
          <p className="text-sm text-gray-500">No active bank accounts. Create one below.</p>
        ) : (
          <div className="space-y-4">
            {activeRibs.map((rib) => (
              <Card key={rib.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-medium text-gray-900">{rib.label}</h4>
                      {rib.bank_name && (
                        <p className="text-sm text-gray-500 mt-1">{rib.bank_name}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded">
                        Active
                      </span>
                      {rib.is_default && (
                        <span className="inline-flex px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded">
                          Default
                        </span>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <dl className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
                    {rib.account_holder && (
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Account Holder</dt>
                        <dd className="mt-1 text-sm text-gray-900">{rib.account_holder}</dd>
                      </div>
                    )}
                    <div>
                      <dt className="text-sm font-medium text-gray-500">IBAN</dt>
                      <dd className="mt-1 text-sm text-gray-900 font-mono">{rib.iban}</dd>
                    </div>
                    {rib.bic && (
                      <div>
                        <dt className="text-sm font-medium text-gray-500">BIC</dt>
                        <dd className="mt-1 text-sm text-gray-900 font-mono">{rib.bic}</dd>
                      </div>
                    )}
                    {rib.additional_info && (
                      <div className="sm:col-span-2">
                        <dt className="text-sm font-medium text-gray-500">Additional Info</dt>
                        <dd className="mt-1 text-sm text-gray-900">{rib.additional_info}</dd>
                      </div>
                    )}
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Created</dt>
                      <dd className="mt-1 text-sm text-gray-500">{formatDate(rib.created_at)}</dd>
                    </div>
                  </dl>
                  <div className="mt-4 flex items-center gap-2 flex-wrap">
                    {!rib.is_default && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleSetDefault(rib)}
                        disabled={isPending}
                      >
                        Set as Default
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setEditingRib(rib)}
                      disabled={isPending}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleToggleActive(rib)}
                      disabled={isPending}
                    >
                      Deactivate
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleDelete(rib)}
                      disabled={isPending}
                    >
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Inactive RIBs */}
      {inactiveRibs.length > 0 && (
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-4">Inactive Bank Accounts</h3>
          <div className="space-y-4">
            {inactiveRibs.map((rib) => (
              <Card key={rib.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-medium text-gray-900">{rib.label}</h4>
                      {rib.bank_name && (
                        <p className="text-sm text-gray-500 mt-1">{rib.bank_name}</p>
                      )}
                    </div>
                    <span className="inline-flex px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded">
                      Inactive
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <dl className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
                    <div>
                      <dt className="text-sm font-medium text-gray-500">IBAN</dt>
                      <dd className="mt-1 text-sm text-gray-500 font-mono">{rib.iban}</dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Created</dt>
                      <dd className="mt-1 text-sm text-gray-500">{formatDate(rib.created_at)}</dd>
                    </div>
                  </dl>
                  <div className="mt-4 flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleToggleActive(rib)}
                      disabled={isPending}
                    >
                      Reactivate
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleDelete(rib)}
                      disabled={isPending}
                    >
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Create/Edit Form */}
      {(showForm || editingRib) && (
        <Card>
          <CardHeader>
            <h3 className="font-medium text-gray-900">
              {editingRib ? "Edit Bank Account" : "Add New Bank Account"}
            </h3>
          </CardHeader>
          <CardContent>
            <form onSubmit={editingRib ? handleUpdate : handleCreate} className="space-y-4">
              <FormField label="Label" required>
                <Input
                  id="label"
                  name="label"
                  defaultValue={editingRib?.label || ""}
                  required
                  placeholder="e.g., Credit Agricole - Pro"
                />
              </FormField>

              <FormField label="Bank Name">
                <Input
                  id="bank_name"
                  name="bank_name"
                  defaultValue={editingRib?.bank_name || ""}
                  placeholder="e.g., Crédit Agricole"
                />
              </FormField>

              <FormField label="Account Holder">
                <Input
                  id="account_holder"
                  name="account_holder"
                  defaultValue={editingRib?.account_holder || ""}
                  placeholder="e.g., Tim Benniks"
                />
              </FormField>

              <FormField label="IBAN" required>
                <Input
                  id="iban"
                  name="iban"
                  defaultValue={editingRib?.iban || ""}
                  required
                  placeholder="FR76 1234 5678 9012 3456 7890 123"
                  className="font-mono"
                />
              </FormField>

              <FormField label="BIC (SWIFT)">
                <Input
                  id="bic"
                  name="bic"
                  defaultValue={editingRib?.bic || ""}
                  placeholder="AGRIFRPPXXX"
                  className="font-mono"
                />
              </FormField>

              <FormField label="Additional Info">
                <Textarea
                  id="additional_info"
                  name="additional_info"
                  defaultValue={editingRib?.additional_info || ""}
                  placeholder="e.g., Domiciliation: Agence de Nogaro"
                  rows={3}
                />
              </FormField>

              <div className="flex items-center gap-2 pt-4">
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={isPending}
                  disabled={isPending}
                >
                  {editingRib ? "Update" : "Create"} Bank Account
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={cancelForm}
                  disabled={isPending}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Add New Button */}
      {!showForm && !editingRib && (
        <div>
          <Button
            variant="primary"
            onClick={() => setShowForm(true)}
            disabled={isPending}
          >
            Add New Bank Account
          </Button>
        </div>
      )}
    </div>
  );
}


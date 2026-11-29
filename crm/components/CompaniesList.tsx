"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/crm/lib/api";
import type { CrmCompanyRow } from "@/crm/types";
import CrmPageContent from "@/crm/components/layout/CrmPageContent";
import CrmPageHeader from "@/crm/components/layout/CrmPageHeader";
import Table, { type Column } from "@/crm/components/ui/Table";
import LoadingSpinner from "@/crm/components/ui/LoadingSpinner";
import PrimaryButton from "@/crm/components/ui/PrimaryButton";
import SelectField from "@/crm/components/ui/SelectField";
import { NewClientAccountModal } from "@/crm/components/cpr35/ClientAccountPanels";
import { getCachedCurrentUser } from "@/crm/lib/currentUserCache";
import { canEditTerms } from "@/crm/lib/cpr35";

export default function CompaniesList() {
  const router = useRouter();
  const [rows, setRows] = useState<CrmCompanyRow[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [clientsOnly, setClientsOnly] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const canCreate = canEditTerms(getCachedCurrentUser()?.role ?? null);

  const [loadedSearch, setLoadedSearch] = useState<string | null>(null);
  const loadKey = `${search}|${clientsOnly}`;

  useEffect(() => {
    const timer = setTimeout(() => {
      const params: Record<string, string> = {};
      if (search.trim()) params.search = search.trim();
      if (clientsOnly) params.clients = "true";
      api
        .listCompanies(Object.keys(params).length ? params : undefined)
        .then((res) => {
          setRows(res.items);
          setTotal(res.total);
          setError(null);
        })
        .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not load companies"))
        .finally(() => setLoadedSearch(loadKey));
    }, search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [search, clientsOnly, loadKey]);

  const loading = loadedSearch !== loadKey;

  const columns: Column<CrmCompanyRow>[] = [
    {
      key: "legalName",
      header: "Company",
      render: (value, row) => (
        <span className="text-sm font-medium text-ink">
          {String(value)}
          {row.isClient && <span className="ml-2 rounded-full bg-brand-muted px-2 py-0.5 text-xs text-brand">Client</span>}
        </span>
      ),
    },
    {
      key: "tags",
      header: "Tags",
      render: (_value, row) => (row.tags?.length ? row.tags.map((t) => t.name).join(", ") : "—"),
    },
    {
      key: "matterCount",
      header: "Matters",
      render: (value) => String(value ?? 0),
    },
    {
      key: "companyNumber",
      header: "Company number",
      render: (value) => (value ? String(value) : "—"),
    },
    {
      key: "domain",
      header: "Domain",
      render: (value) => (value ? String(value) : "—"),
    },
    {
      key: "contactCount",
      header: "Contacts",
      render: (value) => String(value ?? 0),
    },
  ];

  return (
    <CrmPageContent>
      <CrmPageHeader
        title="Companies"
        subtitle={`${total} total`}
        actions={
          <>
            <SelectField
              aria-label="Show"
              variant="filter"
              value={clientsOnly ? "clients" : "all"}
              onChange={(e) => setClientsOnly(e.target.value === "clients")}
              className="w-auto"
            >
              <option value="all">All companies</option>
              <option value="clients">Client accounts</option>
            </SelectField>
            {canCreate && (
              <PrimaryButton type="button" className="w-auto px-5" onClick={() => setNewOpen(true)}>
                New client account
              </PrimaryButton>
            )}
          </>
        }
      />
      <NewClientAccountModal isOpen={newOpen} onClose={() => setNewOpen(false)} />
      {error ? <p className="text-sm text-orange-700">{error}</p> : null}
      {loading && rows.length === 0 ? (
        <LoadingSpinner />
      ) : (
        <Table
          title="All companies"
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search companies…"
          columns={columns}
          data={rows}
          getRowKey={(row) => row.id}
          onRowClick={(row) => router.push(`/crm/companies/${row.id}`)}
          emptyMessage="No companies yet. Add a client account, or add firms from Find Firms."
          totalCount={total}
        />
      )}
    </CrmPageContent>
  );
}

import { useMemo, useState } from "react";
import { Badge } from "lx_client/js/components/Badge";
import { Input } from "lx_client/js/components/Input";
import { Select } from "lx_client/js/components/Select";
import { Skeleton } from "lx_client/js/components/Skeleton";
import { Table } from "lx_client/js/components/Table";
import type { TableColumnDef } from "lx_client/js/components/Table";
import { API_BASE_URL } from "../../api/config";
import { useBxWealthDocumentsQuery } from "../../query/bxWealthQueries";
import type { BxWealthDocument } from "../../types/bxWealth";
import { familyLabel, formatDate } from "./format";

/** Filterable document index. */
export function DocumentsTab() {
  const documents = useBxWealthDocumentsQuery();
  const [family, setFamily] = useState("");
  const [taxYear, setTaxYear] = useState("");
  const [query, setQuery] = useState("");

  const families = useMemo(() => {
    const values = new Set(
      (documents.data?.items ?? []).map((document) => document.document_family),
    );
    return Array.from(values).sort();
  }, [documents.data?.items]);

  const years = useMemo(() => {
    const values = new Set(
      (documents.data?.items ?? [])
        .map((document) => document.tax_year)
        .filter((year): year is number => typeof year === "number"),
    );
    return Array.from(values).sort((a, b) => b - a);
  }, [documents.data?.items]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (documents.data?.items ?? []).filter((document) => {
      if (family && document.document_family !== family) return false;
      if (taxYear && String(document.tax_year ?? "") !== taxYear) return false;
      if (
        needle &&
        !document.display_filename.toLowerCase().includes(needle) &&
        !(document.fund_code ?? "").toLowerCase().includes(needle)
      ) {
        return false;
      }
      return true;
    });
  }, [documents.data?.items, family, taxYear, query]);

  const columns = useMemo<TableColumnDef<BxWealthDocument>[]>(
    () => [
      {
        id: "document",
        header: "Document",
        cell: ({ row }) => (
          <a
            href={`${API_BASE_URL}${row.original.content_url}`}
            target="_blank"
            rel="noreferrer"
          >
            {row.original.display_filename}
          </a>
        ),
      },
      {
        id: "family",
        header: "Family",
        cell: ({ row }) => (
          <Badge tone={row.original.document_family.includes("k1") ? "info" : "neutral"}>
            {familyLabel(row.original.document_family)}
          </Badge>
        ),
      },
      {
        id: "fund",
        header: "Fund",
        cell: ({ row }) => row.original.fund_code ?? "—",
      },
      {
        id: "date",
        header: "Date",
        cell: ({ row }) => formatDate(row.original.document_date),
      },
      {
        id: "tax-year",
        header: "Tax year",
        cell: ({ row }) => row.original.tax_year ?? "—",
      },
      {
        id: "size",
        header: "Size",
        cell: ({ row }) => `${Math.round(row.original.size_bytes / 1024)} KB`,
      },
    ],
    [],
  );

  if (documents.isLoading) return <Skeleton height="12rem" />;
  if (documents.isError) {
    return (
      <p role="alert" className="bxw_error">
        The document index could not be loaded.
      </p>
    );
  }

  return (
    <div className="bxw_panel">
      <div className="bxw_panel_header">
        <div>
          <h2>Documents</h2>
          <p className="bxw_muted">
            {filtered.length} of {documents.data?.total ?? 0} documents
          </p>
        </div>
      </div>
      <div className="bxw_filters">
        <Input
          id="bxw-document-search"
          label="Search"
          type="search"
          value={query}
          onChange={setQuery}
          placeholder="Filename or fund"
        />
        <Select
          id="bxw-document-family"
          label="Family"
          value={family}
          onChange={setFamily}
          options={[
            { value: "", label: "All families" },
            ...families.map((value) => ({
              value,
              label: familyLabel(value),
            })),
          ]}
        />
        <Select
          id="bxw-document-year"
          label="Tax year"
          value={taxYear}
          onChange={setTaxYear}
          options={[
            { value: "", label: "All years" },
            ...years.map((value) => ({
              value: String(value),
              label: String(value),
            })),
          ]}
        />
      </div>
      <Table
        tableKey="bxw-documents"
        columns={columns}
        data={filtered}
        enableSorting={false}
        enableFiltering={false}
        enablePagination
        enableColumnCustomization={false}
        pageSize={25}
      />
    </div>
  );
}

import { useDeferredValue, useMemo, useState } from "react";
import { Alert } from "lx_client/js/components/Alert";
import { Badge } from "lx_client/js/components/Badge";
import { Button } from "lx_client/js/components/Button";
import { Input } from "lx_client/js/components/Input";
import { Select } from "lx_client/js/components/Select";
import { Table } from "lx_client/js/components/Table";
import type { TableColumnDef } from "lx_client/js/components/Table";
import { useBxWealthDocumentsQuery } from "../../query/bxWealthQueries";
import { useDocumentViewer } from "./DocumentViewer";
import type { BxWealthDocument } from "../../types/bxWealth";
import {
  familyLabel,
  formatBytes,
  formatDate,
} from "./format";

/** Filterable, sortable document index. */
export function DocumentsTab() {
  const documents = useBxWealthDocumentsQuery();
  const { openDocument } = useDocumentViewer();
  const [search, setSearch] = useState("");
  const [family, setFamily] = useState("");
  const [taxYear, setTaxYear] = useState("");
  const [fund, setFund] = useState("");
  const deferredSearch = useDeferredValue(search);

  const items = documents.data?.items ?? [];

  const families = useMemo(
    () =>
      Array.from(new Set(items.map((document) => document.document_family)))
        .map((value) => ({ value, label: familyLabel(value) }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [items],
  );

  const years = useMemo(
    () =>
      Array.from(
        new Set(
          items
            .map((document) => document.tax_year)
            .filter((year): year is number => typeof year === "number"),
        ),
      ).sort((a, b) => b - a),
    [items],
  );

  const funds = useMemo(
    () =>
      Array.from(
        new Set(
          items
            .map((document) => document.fund_code)
            .filter((code): code is string => Boolean(code)),
        ),
      ).sort(),
    [items],
  );

  const filtered = useMemo(() => {
    const needle = deferredSearch.trim().toLowerCase();
    return items.filter((document) => {
      if (family && document.document_family !== family) return false;
      if (taxYear && String(document.tax_year ?? "") !== taxYear) return false;
      if (fund && document.fund_code !== fund) return false;
      if (
        needle &&
        !document.display_filename.toLowerCase().includes(needle) &&
        !(document.fund_code ?? "").toLowerCase().includes(needle)
      ) {
        return false;
      }
      return true;
    });
  }, [items, deferredSearch, family, taxYear, fund]);

  const columns = useMemo<TableColumnDef<BxWealthDocument>[]>(
    () => [
      {
        id: "document",
        accessorKey: "display_filename",
        header: "Document",
        cell: ({ row }) => (
          <Button
            variant="ghost"
            className="bxw_document_link"
            title={row.original.display_filename}
            onClick={() =>
              openDocument({
                documentId: row.original.id,
                title: row.original.display_filename,
              })
            }
          >
            {row.original.display_filename}
          </Button>
        ),
      },
      {
        id: "family",
        accessorKey: "document_family",
        header: "Family",
        cell: ({ row }) => (
          <Badge
            tone={
              row.original.document_family.includes("k1") ? "info" : "neutral"
            }
          >
            {familyLabel(row.original.document_family)}
          </Badge>
        ),
      },
      {
        id: "fund",
        accessorKey: "fund_code",
        header: "Fund",
        cell: ({ row }) => row.original.fund_code ?? "—",
      },
      {
        id: "date",
        accessorKey: "document_date",
        header: "Date",
        cell: ({ row }) => formatDate(row.original.document_date),
      },
      {
        id: "tax-year",
        accessorKey: "tax_year",
        header: "Tax year",
        cell: ({ row }) => row.original.tax_year ?? "—",
      },
      {
        id: "size",
        accessorKey: "size_bytes",
        header: "Size",
        cell: ({ row }) => formatBytes(row.original.size_bytes),
      },
    ],
    [openDocument],
  );

  const clear = () => {
    setSearch("");
    setFamily("");
    setTaxYear("");
    setFund("");
  };
  const hasFilters = Boolean(search || family || taxYear || fund);

  if (documents.isError) {
    return (
      <Alert
        tone="error"
        title="Document index unavailable"
        action={
          <Button variant="secondary" onClick={() => void documents.refetch()}>
            Retry
          </Button>
        }
      >
        The document index could not be loaded.
      </Alert>
    );
  }

  return (
    <section className="bxw_panel bxw_panel_fill" aria-label="Documents">
      <div className="bxw_panel_header">
        <div>
          <h2>Documents</h2>
          <p className="bxw_muted">
            {filtered.length} of {items.length} documents
            {hasFilters ? " match these filters" : ""}
          </p>
        </div>
      </div>

      <div className="bxw_filter_toolbar" aria-label="Document filters">
        <Input
          id="bxw-document-search"
          label="Search"
          type="search"
          value={search}
          onChange={setSearch}
          placeholder="Filename or fund"
        />
        <Select
          id="bxw-document-family"
          label="Family"
          value={family}
          onChange={setFamily}
          options={[
            { value: "", label: "All families" },
            ...families,
          ]}
        />
        <Select
          id="bxw-document-year"
          label="Tax year"
          value={taxYear}
          onChange={setTaxYear}
          options={[
            { value: "", label: "All years" },
            ...years.map((year) => ({
              value: String(year),
              label: String(year),
            })),
          ]}
        />
        <Select
          id="bxw-document-fund"
          label="Fund"
          value={fund}
          onChange={setFund}
          options={[
            { value: "", label: "All funds" },
            ...funds.map((code) => ({ value: code, label: code })),
          ]}
        />
        <Button
          variant="secondary"
          className="bxw_clear_filters"
          onClick={clear}
          disabled={!hasFilters}
        >
          Clear filters
        </Button>
      </div>

      {!documents.isPending && filtered.length === 0 ? (
        <Alert
          tone="neutral"
          title="No documents match"
          action={
            hasFilters ? (
              <Button variant="secondary" onClick={clear}>
                Clear filters
              </Button>
            ) : undefined
          }
        >
          Adjust the search or filter values to see documents.
        </Alert>
      ) : (
        <Table
          tableKey="bxw-documents"
          columns={columns}
          data={filtered}
          loading={documents.isPending}
          skeletonRows={8}
          enableSorting
          enablePagination
          pageSize={25}
          enableFiltering={false}
          enableColumnCustomization={false}
          fillContainer
        />
      )}
    </section>
  );
}

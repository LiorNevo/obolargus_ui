import { useMemo, useState } from "react";
import { Alert } from "lx_client/js/components/Alert";
import { Button } from "lx_client/js/components/Button";
import { Select } from "lx_client/js/components/Select";
import { Table } from "lx_client/js/components/Table";
import type { TableColumnDef } from "lx_client/js/components/Table";
import { useBxWealthTaxQuery } from "../../query/bxWealthQueries";
import type { BxWealthTaxRecord } from "../../types/bxWealth";
import { formatMoney, humanizeLabel } from "./format";
import { SourceLink } from "./SourceLink";
import { TaxRecordModal } from "./TaxRecordModal";

function TotalsPreview({ record }: { record: BxWealthTaxRecord }) {
  const entries = Object.entries(record.key_totals);
  if (entries.length === 0) {
    return <span className="bxw_muted">No key totals</span>;
  }
  return (
    <span className="bxw_totals_preview">
      {entries.slice(0, 2).map(([label, value], index) => (
        <span key={label} className="bxw_totals_item">
          {index > 0 ? " · " : null}
          <span className="bxw_muted">{humanizeLabel(label)}</span>{" "}
          <strong>{formatMoney(value)}</strong>
        </span>
      ))}
      {entries.length > 2 ? (
        <span className="bxw_muted"> · +{entries.length - 2} more</span>
      ) : null}
    </span>
  );
}

/** Filterable tax record index with a full-record dialog. */
export function TaxTab() {
  const tax = useBxWealthTaxQuery();
  const [taxYear, setTaxYear] = useState("");
  const [fund, setFund] = useState("");
  const [jurisdiction, setJurisdiction] = useState("");
  const [selected, setSelected] = useState<BxWealthTaxRecord | null>(null);

  const items = tax.data?.items ?? [];
  const years = useMemo(
    () =>
      Array.from(new Set(items.map((record) => record.tax_year))).sort(
        (a, b) => b - a,
      ),
    [items],
  );
  const funds = useMemo(
    () =>
      Array.from(
        new Set(
          items
            .map((record) => record.fund_code)
            .filter((code): code is string => Boolean(code)),
        ),
      ).sort(),
    [items],
  );

  const filtered = useMemo(
    () =>
      items.filter((record) => {
        if (taxYear && String(record.tax_year) !== taxYear) return false;
        if (fund && record.fund_code !== fund) return false;
        if (jurisdiction && record.jurisdiction !== jurisdiction) return false;
        return true;
      }),
    [items, taxYear, fund, jurisdiction],
  );

  const columns = useMemo<TableColumnDef<BxWealthTaxRecord>[]>(
    () => [
      {
        id: "year",
        accessorKey: "tax_year",
        header: "Year",
        cell: ({ row }) => row.original.tax_year,
      },
      {
        id: "fund",
        accessorKey: "fund_code",
        header: "Fund",
        cell: ({ row }) => row.original.fund_code ?? "—",
      },
      {
        id: "form",
        accessorKey: "form_type",
        header: "Form",
        cell: ({ row }) => row.original.form_type,
      },
      {
        id: "jurisdiction",
        accessorKey: "jurisdiction",
        header: "Jurisdiction",
        cell: ({ row }) => humanizeLabel(row.original.jurisdiction ?? "—"),
      },
      {
        id: "totals",
        header: "Key totals",
        cell: ({ row }) => <TotalsPreview record={row.original} />,
      },
      {
        id: "source",
        header: "Source",
        cell: ({ row }) => (
          <SourceLink
            documentId={row.original.source_document_id}
            page={row.original.source_page}
            label={`tax record ${row.original.tax_year}`}
          />
        ),
      },
      {
        id: "actions",
        header: "Details",
        cell: ({ row }) => (
          <Button
            variant="secondary"
            onClick={() => setSelected(row.original)}
          >
            View
          </Button>
        ),
      },
    ],
    [],
  );

  const clear = () => {
    setTaxYear("");
    setFund("");
    setJurisdiction("");
  };
  const hasFilters = Boolean(taxYear || fund || jurisdiction);

  if (tax.isError) {
    return (
      <Alert
        tone="error"
        title="Tax index unavailable"
        action={
          <Button variant="secondary" onClick={() => void tax.refetch()}>
            Retry
          </Button>
        }
      >
        The tax index could not be loaded.
      </Alert>
    );
  }

  return (
    <section className="bxw_panel bxw_panel_fill" aria-label="Tax records">
      <div className="bxw_panel_header">
        <div>
          <h2>Tax documents</h2>
          <p className="bxw_muted">
            {filtered.length} of {items.length} tax records
            {hasFilters ? " match these filters" : ""}
          </p>
        </div>
      </div>
      <div className="bxw_filter_toolbar" aria-label="Tax filters">
        <Select
          id="bxw-tax-year"
          label="Year"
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
          id="bxw-tax-fund"
          label="Fund"
          value={fund}
          onChange={setFund}
          options={[
            { value: "", label: "All funds" },
            ...funds.map((code) => ({ value: code, label: code })),
          ]}
        />
        <Select
          id="bxw-tax-jurisdiction"
          label="Jurisdiction"
          value={jurisdiction}
          onChange={setJurisdiction}
          options={[
            { value: "", label: "All jurisdictions" },
            { value: "federal", label: "Federal" },
            { value: "state", label: "State" },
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

      {!tax.isPending && filtered.length === 0 ? (
        <Alert
          tone="neutral"
          title="No tax records match"
          action={
            hasFilters ? (
              <Button variant="secondary" onClick={clear}>
                Clear filters
              </Button>
            ) : undefined
          }
        >
          Adjust the year, fund, or jurisdiction filters.
        </Alert>
      ) : (
        <Table
          tableKey="bxw-tax"
          columns={columns}
          data={filtered}
          loading={tax.isPending}
          skeletonRows={8}
          enableSorting
          enablePagination
          pageSize={25}
          enableFiltering={false}
          enableColumnCustomization={false}
          fillContainer
        />
      )}

      <TaxRecordModal
        record={selected}
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
      />
    </section>
  );
}

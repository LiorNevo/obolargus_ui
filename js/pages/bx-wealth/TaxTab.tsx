import { useMemo, useState } from "react";
import { Badge } from "lx_client/js/components/Badge";
import { Select } from "lx_client/js/components/Select";
import { Skeleton } from "lx_client/js/components/Skeleton";
import { Table } from "lx_client/js/components/Table";
import type { TableColumnDef } from "lx_client/js/components/Table";
import { useBxWealthTaxQuery } from "../../query/bxWealthQueries";
import type { BxWealthTaxRecord } from "../../types/bxWealth";
import { familyLabel } from "./format";

/** Tax index filtered by year, fund, and jurisdiction. */
export function TaxTab() {
  const tax = useBxWealthTaxQuery();
  const [taxYear, setTaxYear] = useState("");
  const [fund, setFund] = useState("");
  const [jurisdiction, setJurisdiction] = useState("");

  const years = useMemo(
    () =>
      Array.from(
        new Set((tax.data?.items ?? []).map((record) => record.tax_year)),
      ).sort((a, b) => b - a),
    [tax.data?.items],
  );
  const funds = useMemo(
    () =>
      Array.from(
        new Set(
          (tax.data?.items ?? [])
            .map((record) => record.fund_code)
            .filter((code): code is string => Boolean(code)),
        ),
      ).sort(),
    [tax.data?.items],
  );

  const filtered = useMemo(
    () =>
      (tax.data?.items ?? []).filter((record) => {
        if (taxYear && String(record.tax_year) !== taxYear) return false;
        if (fund && record.fund_code !== fund) return false;
        if (jurisdiction && record.jurisdiction !== jurisdiction) return false;
        return true;
      }),
    [tax.data?.items, taxYear, fund, jurisdiction],
  );

  const columns = useMemo<TableColumnDef<BxWealthTaxRecord>[]>(
    () => [
      {
        id: "year",
        header: "Year",
        cell: ({ row }) => row.original.tax_year,
      },
      {
        id: "fund",
        header: "Fund",
        cell: ({ row }) => row.original.fund_code ?? "—",
      },
      {
        id: "form",
        header: "Form",
        cell: ({ row }) => (
          <Badge tone="info">{familyLabel(row.original.document_type)}</Badge>
        ),
      },
      {
        id: "jurisdiction",
        header: "Jurisdiction",
        cell: ({ row }) => row.original.jurisdiction ?? "—",
      },
      {
        id: "totals",
        header: "Key totals",
        cell: ({ row }) => {
          const entries = Object.entries(row.original.key_totals);
          if (entries.length === 0) {
            return <span className="bxw_muted">No key totals parsed</span>;
          }
          return (
            <ul className="bxw_inline_list">
              {entries.slice(0, 4).map(([label, value]) => (
                <li key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </li>
              ))}
            </ul>
          );
        },
      },
    ],
    [],
  );

  if (tax.isLoading) return <Skeleton height="12rem" />;
  if (tax.isError) {
    return (
      <p role="alert" className="bxw_error">
        The tax index could not be loaded.
      </p>
    );
  }

  return (
    <div className="bxw_panel">
      <div className="bxw_panel_header">
        <div>
          <h2>Tax documents</h2>
          <p className="bxw_muted">
            {filtered.length} of {tax.data?.total ?? 0} tax records
          </p>
        </div>
      </div>
      <div className="bxw_filters">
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
      </div>
      <Table
        tableKey="bxw-tax"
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

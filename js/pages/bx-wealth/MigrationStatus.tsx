import { useMemo } from "react";
import { Badge } from "lx_client/js/components/Badge";
import { Skeleton } from "lx_client/js/components/Skeleton";
import { Table } from "lx_client/js/components/Table";
import type { TableColumnDef } from "lx_client/js/components/Table";
import { useBxWealthMigrationsQuery } from "../../query/bxWealthQueries";
import type { BxWealthMigrationSet } from "../../types/bxWealth";
import { formatDate } from "./format";

/** Read-only migration package status. */
export function MigrationStatus() {
  const migrations = useBxWealthMigrationsQuery();

  const columns = useMemo<TableColumnDef<BxWealthMigrationSet>[]>(
    () => [
      {
        id: "package",
        header: "Package",
        cell: ({ row }) => row.original.package_version,
      },
      {
        id: "schema",
        header: "Schema",
        cell: ({ row }) => row.original.schema_version,
      },
      {
        id: "dataset",
        header: "Dataset",
        cell: ({ row }) => row.original.dataset_id.slice(0, 8),
      },
      {
        id: "status",
        header: "Status",
        cell: ({ row }) => (
          <Badge
            tone={
              row.original.status === "applied" ||
              row.original.status === "verified"
                ? "success"
                : row.original.status === "failed"
                  ? "danger"
                  : "info"
            }
          >
            {row.original.status}
          </Badge>
        ),
      },
      {
        id: "generated",
        header: "Generated",
        cell: ({ row }) => formatDate(row.original.generated_at),
      },
      {
        id: "applied",
        header: "Applied",
        cell: ({ row }) => formatDate(row.original.applied_at),
      },
    ],
    [],
  );

  if (migrations.isLoading) return <Skeleton height="10rem" />;
  if (migrations.isError) {
    return (
      <p role="alert" className="bxw_error">
        Migration sets could not be loaded.
      </p>
    );
  }

  return (
    <div className="bxw_panel">
      <div className="bxw_panel_header">
        <div>
          <h2>Migration packages</h2>
          <p className="bxw_muted">
            Encrypted schema + seed packages generated from the approved
            historical dataset. This is a one-time bootstrap; ongoing BX Wealth
            documents must be uploaded from the Data Load page and never
            generate a migration.
          </p>
        </div>
      </div>
      {migrations.data?.items.length ? (
        <Table
          tableKey="bxw-migrations"
          columns={columns}
          data={migrations.data.items}
          enableSorting={false}
          enableFiltering={false}
          enablePagination={false}
          enableColumnCustomization={false}
        />
      ) : (
        <p className="bxw_muted">
          No migration sets. Approve a dataset and run{" "}
          <code>bx-wealth migrations generate</code>.
        </p>
      )}
    </div>
  );
}

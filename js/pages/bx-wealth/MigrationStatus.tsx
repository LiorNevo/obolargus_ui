import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Alert } from "lx_client/js/components/Alert";
import { Badge } from "lx_client/js/components/Badge";
import { Button } from "lx_client/js/components/Button";
import { MetricGrid } from "lx_client/js/components/MetricGrid";
import { Modal } from "lx_client/js/components/Modal";
import { Table } from "lx_client/js/components/Table";
import type { TableColumnDef } from "lx_client/js/components/Table";
import { useBxWealthMigrationsQuery } from "../../query/bxWealthQueries";
import type { BxWealthMigrationSet } from "../../types/bxWealth";
import { formatDateTime, humanizeLabel } from "./format";

function migrationTone(
  status: string,
): "success" | "warning" | "danger" | "info" {
  if (status === "applied" || status === "verified") return "success";
  if (status === "failed") return "danger";
  return "info";
}

function MigrationDetail({
  migration,
  onClose,
}: {
  migration: BxWealthMigrationSet;
  onClose: () => void;
}) {
  return (
    <Modal
      open
      onClose={onClose}
      title={`Migration ${migration.package_version}`}
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="bxw_modal_body">
        <MetricGrid
          ariaLabel="Migration facts"
          items={[
            { label: "Package", value: migration.package_version },
            { label: "Schema", value: migration.schema_version },
            {
              label: "Dataset",
              value: migration.dataset_id.slice(0, 8),
              hint: migration.dataset_id,
            },
            { label: "Fingerprint", value: migration.corpus_fingerprint },
          ]}
        />
        <section aria-label="Migration timeline">
          <h3>Timeline</h3>
          <ol className="bxw_timeline">
            <li>
              <strong>Generated</strong>
              <span>{formatDateTime(migration.generated_at)}</span>
            </li>
            <li>
              <strong>Applied</strong>
              <span>{formatDateTime(migration.applied_at)}</span>
            </li>
            <li>
              <strong>Verified</strong>
              <span>{formatDateTime(migration.verified_at)}</span>
            </li>
          </ol>
        </section>
      </div>
    </Modal>
  );
}

/** Read-only migration package status with a detail timeline. */
export function MigrationStatus() {
  const migrations = useBxWealthMigrationsQuery();
  const [selected, setSelected] = useState<BxWealthMigrationSet | null>(null);

  const columns = useMemo<TableColumnDef<BxWealthMigrationSet>[]>(
    () => [
      {
        id: "package",
        accessorKey: "package_version",
        header: "Package",
      },
      {
        id: "schema",
        accessorKey: "schema_version",
        header: "Schema",
      },
      {
        id: "dataset",
        accessorKey: "dataset_id",
        header: "Dataset",
        cell: ({ row }) => row.original.dataset_id.slice(0, 8),
      },
      {
        id: "status",
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <Badge tone={migrationTone(row.original.status)}>
            {humanizeLabel(row.original.status)}
          </Badge>
        ),
      },
      {
        id: "generated",
        accessorKey: "generated_at",
        header: "Generated",
        cell: ({ row }) => formatDateTime(row.original.generated_at),
      },
      {
        id: "applied",
        accessorKey: "applied_at",
        header: "Applied",
        cell: ({ row }) => formatDateTime(row.original.applied_at),
      },
      {
        id: "verified",
        accessorKey: "verified_at",
        header: "Verified",
        cell: ({ row }) => formatDateTime(row.original.verified_at),
      },
      {
        id: "actions",
        header: "Detail",
        cell: ({ row }) => (
          <Button variant="secondary" onClick={() => setSelected(row.original)}>
            View
          </Button>
        ),
      },
    ],
    [],
  );

  if (migrations.isError) {
    return (
      <Alert
        tone="error"
        title="Migration packages unavailable"
        action={
          <Button variant="secondary" onClick={() => void migrations.refetch()}>
            Retry
          </Button>
        }
      >
        The migration package list could not be loaded.
      </Alert>
    );
  }

  return (
    <div className="bxw_stack">
      <Alert tone="info" title="One-time bootstrap artifacts">
        These encrypted schema and seed packages are generated from an approved
        historical dataset. Ongoing documents use{" "}
        <Link to="/data-load">Data Load</Link>, not migrations.
      </Alert>
      <section className="bxw_panel" aria-label="Migration packages">
        <div className="bxw_panel_header">
          <div>
            <h2>Migration packages</h2>
            <p className="bxw_muted">
              Generated packages are immutable; corrections are delivered as new
              versions.
            </p>
          </div>
        </div>
        {migrations.data?.items.length ? (
          <Table
            tableKey="bxw-migrations"
            columns={columns}
            data={migrations.data.items}
            loading={migrations.isPending}
            skeletonRows={4}
            enableSorting
            enablePagination={false}
            enableFiltering={false}
            enableColumnCustomization={false}
          />
        ) : migrations.isPending ? (
          <Table
            tableKey="bxw-migrations"
            columns={columns}
            data={[]}
            loading
            skeletonRows={4}
            enableSorting={false}
            enablePagination={false}
            enableFiltering={false}
            enableColumnCustomization={false}
          />
        ) : (
          <Alert tone="neutral" title="No migration packages">
            Approve a dataset in Bootstrap first; the package can then be
            generated from the command shown there.
          </Alert>
        )}
      </section>
      {selected ? (
        <MigrationDetail
          migration={selected}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </div>
  );
}

import React, { memo, useMemo } from "react";
import { Table } from "lx_client/js/components/Table";
import { Badge } from "lx_client/js/components/Badge";
import { Button } from "lx_client/js/components/Button";
import type { TableColumnDef } from "lx_client/js/components/Table";
import type { SourceCatalogEntry } from "../../types/dataLoad";
import { SourceToggle } from "./SourceToggle";

/** Props for the source catalog. */
export interface SourceCatalogProps {
  sources: SourceCatalogEntry[];
  busySourceId: string | null;
  loading?: boolean;
  refreshing?: boolean;
  onRefresh: () => void;
  onToggle: (source: SourceCatalogEntry, enabled: boolean) => void;
  isPrimaryOwner?: boolean;
  onConnectionAction?: (source: SourceCatalogEntry) => void;
}

/** Table of configured sources, including disabled ones. */
export const SourceCatalog = memo(function SourceCatalog({
  sources,
  busySourceId,
  loading = false,
  refreshing = false,
  onRefresh,
  onToggle,
  isPrimaryOwner = false,
  onConnectionAction,
}: SourceCatalogProps) {
  const enabledCount = sources.filter((source) => source.enabled).length;
  const columns = useMemo<TableColumnDef<SourceCatalogEntry>[]>(
    () => [
      { id: "name", accessorKey: "display_name", header: "Name" },
      { id: "id", accessorKey: "source_id", header: "Id" },
      { id: "priority", accessorKey: "priority", header: "Priority" },
      {
        id: "enabled",
        accessorKey: "enabled",
        header: "Enabled",
        cell: ({ row }) => (row.original.enabled ? "enabled" : "disabled"),
      },
      {
        id: "domains",
        accessorKey: "supported_data_domains",
        header: "Domains",
        cell: ({ row }) => row.original.supported_data_domains.join(", "),
      },
      {
        id: "schemes",
        accessorKey: "supported_schemes",
        header: "Schemes",
        cell: ({ row }) => row.original.supported_schemes.join(", "),
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => (
          <div>
            <SourceToggle
              source={row.original}
              enabledCount={enabledCount}
              busy={busySourceId === row.original.source_id}
              onToggle={onToggle}
            />
            {row.original.connection ? (
              <div className="obolargus_source_connection">
                <Badge
                  tone={
                    row.original.connection.state === "connected"
                      ? "success"
                      : row.original.connection.state === "reconnect_required"
                        ? "warning"
                        : "neutral"
                  }
                >
                  {row.original.connection.state === "connected"
                    ? "Connected"
                    : row.original.connection.state === "reconnect_required"
                      ? "Reconnect required"
                      : "Not connected"}
                </Badge>
                {row.original.connection.message ? (
                  <p className="obolargus_source_reason">
                    {row.original.connection.message}
                  </p>
                ) : null}
                {isPrimaryOwner && onConnectionAction ? (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => onConnectionAction(row.original)}
                  >
                    {row.original.connection.state === "connected"
                      ? "Manage"
                      : row.original.connection.state === "reconnect_required"
                        ? "Reconnect"
                        : "Connect"}
                  </Button>
                ) : null}
              </div>
            ) : null}
            {row.original.unavailable_reason && (
              <p className="obolargus_source_reason">
                {row.original.unavailable_reason}
              </p>
            )}
          </div>
        ),
      },
    ],
    [busySourceId, enabledCount, isPrimaryOwner, onConnectionAction, onToggle],
  );

  return (
    <section aria-label="Sources">
      <h2>Sources</h2>
      <Button type="button" onClick={onRefresh} disabled={loading}>
        Refresh
      </Button>
      {refreshing ? <p role="status">Refreshing sources…</p> : null}
      {loading || sources.length > 0 ? (
        <Table
          tableKey="data-load-sources"
          columns={columns}
          data={sources}
          loading={loading}
          skeletonRows={5}
          enableSorting={false}
          enableFiltering={false}
          enablePagination={false}
        />
      ) : (
        <p>No upstream sources are configured.</p>
      )}
    </section>
  );
});

export default SourceCatalog;

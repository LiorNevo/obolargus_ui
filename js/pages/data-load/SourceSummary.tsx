import { useMemo, useState } from "react";
import { Badge } from "lx_client/js/components/Badge";
import { Button } from "lx_client/js/components/Button";
import { Modal } from "lx_client/js/components/Modal";
import type { SourceCatalogEntry } from "../../types/dataLoad";
import { SourceCatalog } from "./SourceCatalog";
import { SourceToggle } from "./SourceToggle";
import "./source-summary.css";

/** Props for the compact source-health summary. */
export interface SourceSummaryProps {
  sources: SourceCatalogEntry[];
  busySourceId: string | null;
  loading?: boolean;
  refreshing?: boolean;
  onRefresh: () => void;
  onToggle: (source: SourceCatalogEntry, enabled: boolean) => void;
  isPrimaryOwner?: boolean;
  onConnectionAction?: (source: SourceCatalogEntry) => void;
}

/** Compact source health with the full catalog behind a secondary dialog. */
export function SourceSummary({
  sources,
  busySourceId,
  loading = false,
  refreshing = false,
  onRefresh,
  onToggle,
  isPrimaryOwner = false,
  onConnectionAction,
}: SourceSummaryProps) {
  const [manageOpen, setManageOpen] = useState(false);
  const enabledCount = sources.filter((source) => source.enabled).length;
  const visibleSources = useMemo(
    () => [...sources].sort((a, b) => a.priority - b.priority),
    [sources],
  );

  return (
    <section className="obolargus_source_summary" aria-label="Sources">
      <div className="obolargus_source_summary_header">
        <div>
          <h2>Sources</h2>
          <p>{enabledCount} of {sources.length} enabled</p>
        </div>
        <div className="obolargus_source_summary_actions">
          <Button type="button" onClick={onRefresh} disabled={loading}>
            Refresh
          </Button>
          <Button type="button" onClick={() => setManageOpen(true)}>
            Manage sources
          </Button>
        </div>
      </div>
      {refreshing ? <p role="status">Refreshing sources…</p> : null}
      {sources.length === 0 ? (
        <p>No upstream sources are configured.</p>
      ) : (
        <ul className="obolargus_source_summary_list">
          {visibleSources.map((source) => (
            <li key={source.source_id} className="obolargus_source_summary_item">
              <div className="obolargus_source_summary_identity">
                <span className="obolargus_source_summary_name">
                  {source.display_name}
                </span>
                <span className="obolargus_source_summary_meta">
                  {source.source_id} · priority {source.priority}
                </span>
                {source.connection ? (
                  <span className="obolargus_source_connection">
                    <Badge
                      tone={
                        source.connection.state === "connected"
                          ? "success"
                          : source.connection.state === "reconnect_required"
                            ? "warning"
                            : "neutral"
                      }
                    >
                      {source.connection.state === "connected"
                        ? "Connected"
                        : source.connection.state === "reconnect_required"
                          ? "Reconnect required"
                          : "Not connected"}
                    </Badge>
                    {source.connection.message ? (
                      <span className="obolargus_source_reason">
                        {source.connection.message}
                      </span>
                    ) : null}
                  </span>
                ) : null}
                {source.unavailable_reason ? (
                  <span className="obolargus_source_reason">
                    {source.unavailable_reason}
                  </span>
                ) : null}
              </div>
              <div className="obolargus_source_summary_state">
                <Badge tone={source.enabled ? "success" : "neutral"}>
                  {source.enabled ? "enabled" : "disabled"}
                </Badge>
                {isPrimaryOwner && onConnectionAction && source.connection ? (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => onConnectionAction(source)}
                  >
                    {source.connection.state === "connected"
                      ? "Manage"
                      : source.connection.state === "reconnect_required"
                        ? "Reconnect"
                        : "Connect"}
                  </Button>
                ) : null}
                <SourceToggle
                  source={source}
                  enabledCount={enabledCount}
                  busy={busySourceId === source.source_id}
                  onToggle={onToggle}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
      <Modal
        open={manageOpen}
        onClose={() => setManageOpen(false)}
        title="Manage sources"
        className="obolargus_manage_sources_modal"
      >
        <SourceCatalog
          sources={sources}
          busySourceId={busySourceId}
          loading={loading}
          refreshing={refreshing}
          onRefresh={onRefresh}
          onToggle={onToggle}
          isPrimaryOwner={isPrimaryOwner}
          onConnectionAction={onConnectionAction}
        />
      </Modal>
    </section>
  );
}

export default SourceSummary;

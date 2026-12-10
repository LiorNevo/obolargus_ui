import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Alert } from "lx_client/js/components/Alert";
import { Badge } from "lx_client/js/components/Badge";
import { Button } from "lx_client/js/components/Button";
import Loading from "lx_client/js/components/Loading";
import { MetricGrid } from "lx_client/js/components/MetricGrid";
import { Skeleton } from "lx_client/js/components/Skeleton";
import TabPanel from "lx_client/js/components/TabPanel";
import { usePageTitle } from "lx_client/js/navigation/usePageTitle";
import {
  useBxWealthHierarchyQuery,
  useBxWealthStatusQuery,
} from "../query/bxWealthQueries";
import {
  formatCount,
  formatDate,
  formatDateTime,
  formatMoneyOrNotReported,
} from "./bx-wealth/format";
import { DocumentViewerProvider } from "./bx-wealth/DocumentViewer";
import {
  BX_WEALTH_SECTIONS,
  type BxWealthSectionKey,
} from "./bx-wealth/sections";
import "./bx-wealth/bx-wealth.css";

function sectionFromParam(value: string | null): BxWealthSectionKey {
  const match = BX_WEALTH_SECTIONS.find((section) => section.key === value);
  return match?.key ?? "portfolios";
}

/**
 * BX Wealth workspace.
 *
 * Five sections share one owner-scoped data set: portfolios, documents, tax,
 * the one-time bootstrap, and migration packages. Only the active section is
 * mounted; the selected section and portfolio survive a refresh or shared link.
 */
export function BxWealthPage() {
  usePageTitle("BX Wealth");
  const [searchParams, setSearchParams] = useSearchParams();
  const activeKey = sectionFromParam(searchParams.get("tab"));
  const selectedIndex = BX_WEALTH_SECTIONS.findIndex(
    (section) => section.key === activeKey,
  );
  const ActiveSection = BX_WEALTH_SECTIONS[selectedIndex]?.component;
  const status = useBxWealthStatusQuery();
  const hierarchy = useBxWealthHierarchyQuery({
    asOf: searchParams.get("as_of"),
    knownAsOf: searchParams.get("known_as_of"),
  });

  const snapshot = useMemo(() => {
    const root = hierarchy.data?.root ?? null;
    const lastApproved = status.data?.last_approved_dataset ?? null;
    return [
      {
        label: "Value",
        value: formatMoneyOrNotReported(hierarchy.data?.value),
      },
      {
        label: "Remaining capital",
        value: formatMoneyOrNotReported(root?.remaining_invested_capital),
      },
      {
        label: "Documents",
        value: status.data ? formatCount(status.data.counts.documents) : "—",
      },
      {
        label: "Last approved",
        value: lastApproved ? `v${lastApproved.version}` : "None",
        hint: lastApproved ? formatDateTime(lastApproved.approved_at) : undefined,
      },
      {
        label: "As of",
        value: formatDate(hierarchy.data?.as_of),
      },
    ];
  }, [hierarchy.data, status.data]);

  const handleTabSelect = (index: number) => {
    const next = BX_WEALTH_SECTIONS[index];
    if (!next) return;
    const params = new URLSearchParams(searchParams);
    if (next.key === "portfolios") {
      params.delete("tab");
    } else {
      params.set("tab", next.key);
    }
    setSearchParams(params, { replace: true });
  };

  const snapshotLoading =
    (status.isPending && !status.data) || (hierarchy.isPending && !hierarchy.data);
  const statusError = status.isError;
  const hierarchyError = hierarchy.isError;

  return (
    <div className="bxw_page" data-testid="bx-wealth-page">
      <header className="bxw_header">
        <div className="bxw_header_top">
          <div className="bxw_header_text">
            <h1>BX Wealth</h1>
            <p>
              Portfolios are the economic record; Documents and Tax are the
              searchable index; Bootstrap is the one-time historical import.
            </p>
          </div>
          <div className="bxw_header_badges" aria-label="Workspace status">
            {status.isPending ? (
              <Loading compact label="Loading status…" />
            ) : status.isError ? (
              <Badge tone="danger">Status unavailable</Badge>
            ) : (
              <>
                <Badge tone={status.data?.corpus_present ? "success" : "warning"}>
                  {status.data?.corpus_present
                    ? "Document library available"
                    : "Document library missing"}
                </Badge>
                <Badge tone="neutral">
                  Schema {status.data?.schema_version ?? "not applied"}
                </Badge>
              </>
            )}
            {hierarchyError ? (
              <Badge tone="warning">Portfolio hierarchy unavailable</Badge>
            ) : null}
          </div>
        </div>

        {snapshotLoading ? (
          <div className="bxw_snapshot_loading" aria-busy="true">
            <Skeleton width="100%" height="2.5rem" />
          </div>
        ) : (
          <MetricGrid
            ariaLabel="BX Wealth snapshot"
            className="bxw_snapshot"
            items={snapshot}
          />
        )}

        {statusError ? (
          <Alert
            tone="error"
            title="Workspace status unavailable"
            action={
              <Button variant="secondary" onClick={() => void status.refetch()}>
                Retry
              </Button>
            }
          >
            The snapshot could not be loaded. The sections below remain
            available.
          </Alert>
        ) : null}
        {hierarchyError ? (
          <Alert
            tone="warning"
            title="Portfolio hierarchy unavailable"
            action={
              <Button
                variant="secondary"
                onClick={() => void hierarchy.refetch()}
              >
                Retry
              </Button>
            }
          >
            The consolidated hierarchy could not be loaded. Other sections
            remain available.
          </Alert>
        ) : null}
      </header>

      <DocumentViewerProvider>
        <TabPanel
          ariaLabel="BX Wealth sections"
          className="bxw_tabs"
          tabs={BX_WEALTH_SECTIONS.map((section) => ({
            id: section.key,
            header: section.label,
          }))}
          selected={selectedIndex < 0 ? 0 : selectedIndex}
          onSelect={handleTabSelect}
          content={ActiveSection ? <ActiveSection /> : null}
        />
      </DocumentViewerProvider>
    </div>
  );
}

export default BxWealthPage;

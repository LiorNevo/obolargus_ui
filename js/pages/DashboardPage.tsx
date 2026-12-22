import { useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  DashboardDataError,
  DashboardWorkspace,
  useDashboardStore,
} from "lx_client/js/components/Dashboard";
import type { DashboardDataAdapter } from "lx_client/js/components/Dashboard";
import { AUTH_ENABLED } from "../auth/config";
import { useAuthStore } from "../auth/store";
import { OfflineReadSummary } from "../offline/LastUpdatedLabel";
import { queryKeys } from "../query/keys";
import { createDashboardAdapter } from "./dashboard/createDashboardAdapter";
import { createChartAdapter } from "./dashboard/createChartAdapter";

/**
 * Clears a persisted instrument that no longer resolves to an asset.
 *
 * The dashboard store survives schema resets, so an old asset id can remain
 * selected after the database is recreated. When the API answers
 * `unknown_subject`, remove that selection (and matching widget overrides) so
 * the user is taken back to the instrument picker instead of seeing an empty
 * chart.
 */
async function clearStaleInstrument(assetId: string): Promise<void> {
  const store = useDashboardStore.getState();
  const global = store.config.globalControls;
  if (global.instrument?.assetId === assetId) {
    await store.setGlobalControls({ ...global, instrument: null });
  }
  for (const widget of Object.values(store.config.widgets)) {
    if (widget.overrides.instrument?.assetId === assetId) {
      await store.clearWidgetOverride(widget.id, "instrument");
    }
  }
}

function createResilientAdapter(
  queryClient: ReturnType<typeof useQueryClient>,
): DashboardDataAdapter {
  const base = createDashboardAdapter(queryClient);
  return {
    ...base,
    charts: createChartAdapter(queryClient),
    async loadDailyBars(assetId, range, options) {
      try {
        return await base.loadDailyBars(assetId, range, options);
      } catch (caught) {
        if (
          caught instanceof DashboardDataError &&
          caught.code === "unknown_subject"
        ) {
          await clearStaleInstrument(assetId);
          queryClient.removeQueries({
            queryKey: queryKeys.marketSeries.forAsset(assetId),
          });
        }
        throw caught;
      }
    },
  };
}

/**
 * Dashboard page. It owns only HTTP wiring; all dashboard behavior lives in
 * the `lx_client` library.
 */
function legacyPortfolioWidget():
  | { typeId: string; settings: Record<string, unknown> }
  | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const portfolioId = params.get("portfolio");
  if (!portfolioId) return null;
  return {
    typeId: "portfolio-tree",
    settings: {
      portfolioId,
      asOf: params.get("as_of"),
      knownAsOf: params.get("known_as_of"),
    },
  };
}

export function DashboardPage() {
  const queryClient = useQueryClient();
  const initialWidget = useMemo(() => legacyPortfolioWidget(), []);
  const actor = useAuthStore((state) => state.actor);
  const storageScope = AUTH_ENABLED && actor ? actor.id : "local";
  const canImportLegacyDashboard =
    !AUTH_ENABLED || actor?.isPrimaryOwner === true;
  const dataAdapter = useMemo(
    () => createResilientAdapter(queryClient),
    [queryClient],
  );
  return (
    <div className="obolargus_dashboard_page">
      <div className="obolargus_dashboard_page_body">
        <DashboardWorkspace
          key={storageScope}
          storageScope={storageScope}
          canImportLegacyDashboard={canImportLegacyDashboard}
          dataAdapter={dataAdapter}
          toolbarStatus={<OfflineReadSummary />}
          initialWidget={initialWidget}
        />
      </div>
    </div>
  );
}

export default DashboardPage;

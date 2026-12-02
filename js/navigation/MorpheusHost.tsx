import { useMemo, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  MorpheusChatProvider,
  MorpheusHeaderButton,
  MorpheusPanel,
  type MorpheusChatConfig,
  type MorpheusStreamEvent,
} from "lx_client/js/components/MorpheusChat";
import { API_BASE_URL } from "../api/config";
import { useAuthStore } from "../auth/store";
import { apiFetch, type ApiFetchOptions } from "../api/http";
import { openAuthenticatedEventStream } from "../api/sse";
import { createChartAdapter } from "../pages/dashboard/createChartAdapter";
import { createDashboardAdapter } from "../pages/dashboard/createDashboardAdapter";
import { PAGES } from "./pages";

const STATIC_PATHS = new Set(
  PAGES.map((page) => page.path).filter((path) => !path.includes(":")),
);
const DYNAMIC_PREFIXES = ["/automation/flows/", "/automation/runs/"];

function canNavigate(path: string): boolean {
  if (STATIC_PATHS.has(path)) return true;
  return DYNAMIC_PREFIXES.some((prefix) => path.startsWith(prefix));
}

/**
 * Chat URLs are built from `API_BASE_URL`; the shared auth helpers expect a
 * path and prepend it themselves.
 */
const apiPath = (url: string) => url.slice(API_BASE_URL.length);

const authenticatedFetch: typeof fetch = (input, init) => {
  const url =
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.href
        : input.url;
  return apiFetch(apiPath(url), init as ApiFetchOptions);
};

const openEventStream = (
  url: string,
  onEvent: (event: MorpheusStreamEvent) => void,
) =>
  openAuthenticatedEventStream(apiPath(url), {
    onEvent: (event) => onEvent({ event: event.event, data: event.data }),
  });

/** Wraps the shell with the lx_client Morpheus chat provider. */
export function MorpheusHost({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const actorId = useAuthStore((state) => state.actor?.id ?? "anonymous");
  const config = useMemo<MorpheusChatConfig>(() => {
    const charts = createChartAdapter(queryClient);
    return {
      apiBaseUrl: `${API_BASE_URL}/morpheus`,
      navigate: (path) => navigate(path),
      canNavigate,
      maskSelectors: ["[data-morpheus-sensitive]"],
      storageNamespace: "obolargus_morpheus_chat",
      libraryNamespace: `obolargus_morpheus_library_${actorId}`,
      fetchImpl: authenticatedFetch,
      openEventStream,
      surfaces: {
        adapters: ["dashboardData", "instrumentSearch"],
        services: {
          dashboardData: createDashboardAdapter(
            queryClient,
            undefined,
            charts,
          ),
          instrumentSearch: charts.searchInstruments,
        },
      },
    };
  }, [actorId, navigate, queryClient]);
  return (
    <MorpheusChatProvider config={config}>{children}</MorpheusChatProvider>
  );
}

/** Shared visibility rule for the Morpheus panel action. */
function morpheusHidden(pathname: string): boolean {
  return (
    pathname.startsWith("/morpheus") ||
    /^\/automation\/flows\/[^/]+\/?$/.test(pathname)
  );
}

/** Header action for the docked panel; hidden on the full-page chat/editor. */
export function MorpheusHeaderAction() {
  const location = useLocation();
  if (morpheusHidden(location.pathname)) return null;
  return <MorpheusHeaderButton />;
}

/**
 * Docked panel. The header action opens it; the avatar never floats over page
 * content. Hidden on the full-page chat route and the flow editor.
 */
export function MorpheusHostChat() {
  const location = useLocation();
  if (morpheusHidden(location.pathname)) return null;
  return <MorpheusPanel />;
}

import { lazy, Suspense, type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import type { PageDefinition } from "lx_client/js/navigation/types";
import PlaceholderPage from "lx_client/js/components/PlaceholderPage";
import { TestPage } from "../components/TestPage";
import { LegacyPortfoliosRedirect } from "../pages/LegacyPortfoliosRedirect";

// Page entry points are split out of the app shell so an offline launch can
// render navigation before a page chunk is requested.
const LazyDashboardPage = lazy(() => import("../pages/DashboardPage"));
const LazyDataLoadPage = lazy(() => import("../pages/DataLoadPage"));
const LazyDocumentsTaxPage = lazy(() => import("../pages/DocumentsTaxPage"));
const LazySemanticLayerPage = lazy(() => import("../pages/SemanticLayerPage"));
const LazyCalendarsPage = lazy(() => import("../pages/CalendarsPage"));
const LazyAutomationLandingPage = lazy(
  () => import("../pages/automation/AutomationLandingPage"),
);
const LazyAutomationListPage = lazy(
  () => import("../pages/automation/AutomationListPage"),
);
const LazyFlowEditorPage = lazy(
  () => import("../pages/automation/FlowEditorPage"),
);
const LazyRunListPage = lazy(() => import("../pages/automation/RunListPage"));
const LazyRunDetailPage = lazy(
  () => import("../pages/automation/RunDetailPage"),
);
const LazyMorpheusPage = lazy(() => import("../pages/MorpheusPage"));

function suspense(element: ReactNode): ReactNode {
  return (
    <Suspense
      fallback={
        <div role="status" aria-live="polite" style={{ padding: 16 }}>
          Loading…
        </div>
      }
    >
      {element}
    </Suspense>
  );
}

/**
 * User-facing page registry for the financial workspace.
 *
 * The dashboard is the landing page. Data Load, the semantic layer, calendars,
 * automation, Documents & Tax, and Morpheus are available; unshipped
 * areas render an honest "not yet available" placeholder until they ship. The developer-only component test page is registered last with
 * `showInNavigation: false`, so it resolves by direct URL but never appears in
 * user navigation. A hidden `/dashboard` redirect keeps existing bookmarks
 * working. Visibility is explicit on every page; authentication enforcement is
 * deferred, so the application currently supplies a temporary permissive
 * access context.
 */
export const PAGES: PageDefinition[] = [
  {
    id: "dashboard",
    path: "/",
    label: "Dashboard",
    title: "Dashboard",
    visibility: "restricted",
    requiredPermission: "workspace:view",
    availability: "available",
    showInNavigation: true,
    element: suspense(<LazyDashboardPage />),
  },
  {
    id: "data-load",
    path: "/data-load",
    label: "Data Load",
    title: "Data Load",
    visibility: "restricted",
    requiredPermission: "workspace:view",
    availability: "available",
    showInNavigation: true,
    element: suspense(<LazyDataLoadPage />),
  },
  {
    id: "semantic-layer",
    path: "/semantic-layer",
    label: "Semantic Layer",
    title: "Semantic Layer",
    visibility: "restricted",
    requiredPermission: "workspace:view",
    availability: "available",
    showInNavigation: true,
    element: suspense(<LazySemanticLayerPage />),
  },
  {
    id: "calendars",
    path: "/calendars",
    label: "Calendars",
    title: "Exchange calendars",
    visibility: "restricted",
    requiredPermission: "workspace:view",
    availability: "available",
    showInNavigation: true,
    element: suspense(<LazyCalendarsPage />),
  },
  {
    id: "automation",
    path: "/automation",
    label: "Automation",
    title: "Automation",
    visibility: "restricted",
    requiredPermission: "workspace:view",
    availability: "available",
    showInNavigation: true,
    element: suspense(<LazyAutomationLandingPage />),
  },
  {
    id: "automation-flows",
    path: "/automation/flows",
    label: "Flows",
    title: "Flows",
    visibility: "restricted",
    requiredPermission: "workspace:view",
    availability: "available",
    showInNavigation: false,
    element: suspense(<LazyAutomationListPage />),
  },
  {
    id: "automation-flow",
    path: "/automation/flows/:flowId",
    label: "Flow editor",
    title: "Flow editor",
    visibility: "restricted",
    requiredPermission: "workspace:view",
    availability: "available",
    showInNavigation: false,
    element: suspense(<LazyFlowEditorPage />),
  },
  {
    id: "automation-runs",
    path: "/automation/runs",
    label: "Automation runs",
    title: "Automation runs",
    visibility: "restricted",
    requiredPermission: "workspace:view",
    availability: "available",
    showInNavigation: true,
    element: suspense(<LazyRunListPage />),
  },
  {
    id: "automation-run",
    path: "/automation/runs/:runId",
    label: "Run detail",
    title: "Run detail",
    visibility: "restricted",
    requiredPermission: "workspace:view",
    availability: "available",
    showInNavigation: false,
    element: suspense(<LazyRunDetailPage />),
  },
  {
    id: "morpheus",
    path: "/morpheus",
    label: "Morpheus",
    title: "Morpheus",
    visibility: "restricted",
    requiredPermission: "workspace:view",
    availability: "available",
    showInNavigation: true,
    element: suspense(<LazyMorpheusPage />),
  },
  {
    id: "portfolios-legacy",
    path: "/portfolios",
    label: "Portfolios",
    title: "Portfolios",
    visibility: "restricted",
    requiredPermission: "portfolio:view",
    availability: "available",
    showInNavigation: false,
    element: <LegacyPortfoliosRedirect />,
  },
  {
    id: "documents",
    path: "/documents",
    label: "Documents & Tax",
    title: "Documents & Tax",
    visibility: "restricted",
    requiredPermission: "portfolio:view",
    availability: "available",
    showInNavigation: true,
    element: suspense(<LazyDocumentsTaxPage />),
  },
  {
    id: "analysis",
    path: "/analysis",
    label: "Analysis",
    title: "Analysis",
    visibility: "restricted",
    requiredPermission: "analysis:view",
    availability: "not_yet_available",
    showInNavigation: true,
    element: <PlaceholderPage title="Analysis" />,
  },
  {
    id: "rules",
    path: "/rules",
    label: "Rules",
    title: "Rules",
    visibility: "restricted",
    requiredPermission: "rules:view",
    availability: "not_yet_available",
    showInNavigation: true,
    element: <PlaceholderPage title="Rules" />,
  },
  {
    id: "settings",
    path: "/settings",
    label: "Settings",
    title: "Settings",
    visibility: "restricted",
    requiredPermission: "settings:view",
    availability: "not_yet_available",
    showInNavigation: true,
    element: <PlaceholderPage title="Settings" />,
  },
  {
    id: "dashboard-redirect",
    path: "/dashboard",
    label: "Dashboard",
    title: "Dashboard",
    visibility: "restricted",
    requiredPermission: "workspace:view",
    availability: "available",
    showInNavigation: false,
    element: <Navigate to="/" replace />,
  },
  {
    id: "component-test",
    path: "/__components",
    label: "Component test",
    title: "Component test",
    visibility: "restricted",
    requiredPermission: "dev:tools",
    availability: "available",
    showInNavigation: false,
    element: <TestPage />,
  },
];

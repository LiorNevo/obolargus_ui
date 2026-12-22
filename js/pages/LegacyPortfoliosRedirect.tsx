import { Navigate, useLocation } from "react-router-dom";

const DOCUMENT_TABS = new Set(["documents", "tax", "bootstrap", "migrations"]);

/**
 * Retires the standalone Portfolios page while keeping old bookmarks working.
 * Document/tax tabs continue to open the Documents & Tax workspace; portfolio
 * deep links land on the dashboard (the portfolio tree widget's home).
 */
export function LegacyPortfoliosRedirect() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const tab = params.get("tab");
  if (tab && DOCUMENT_TABS.has(tab)) {
    const next = new URLSearchParams(location.search);
    next.delete("portfolio");
    next.set("tab", tab);
    const query = next.toString();
    return <Navigate to={`/documents${query ? `?${query}` : ""}${location.hash}`} replace />;
  }
  return <Navigate to={`/${location.search}${location.hash}`} replace />;
}

export default LegacyPortfoliosRedirect;

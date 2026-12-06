import { useState } from "react";
import TabPanel from "lx_client/js/components/TabPanel";
import { usePageTitle } from "lx_client/js/navigation/usePageTitle";
import { Badge } from "lx_client/js/components/Badge";
import { Skeleton } from "lx_client/js/components/Skeleton";
import { useBxWealthStatusQuery } from "../query/bxWealthQueries";
import { DocumentsTab } from "./bx-wealth/DocumentsTab";
import { ImportTab } from "./bx-wealth/ImportTab";
import { MigrationStatus } from "./bx-wealth/MigrationStatus";
import { PortfolioTab } from "./bx-wealth/PortfolioTab";
import { TaxTab } from "./bx-wealth/TaxTab";
import "./bx-wealth/bx-wealth.css";

/**
 * BX Wealth workspace.
 *
 * Five tabs share one owner-scoped data set: portfolios, documents, tax,
 * import/review, and migration package status.
 */
export function BxWealthPage() {
  usePageTitle("BX Wealth");
  const status = useBxWealthStatusQuery();
  const [tab, setTab] = useState(0);
  const tabs = [
    { header: "Portfolios", component: <PortfolioTab /> },
    { header: "Documents", component: <DocumentsTab /> },
    { header: "Tax", component: <TaxTab /> },
    { header: "Import", component: <ImportTab /> },
    { header: "Migrations", component: <MigrationStatus /> },
  ];

  return (
    <div className="obolargus_panel bxw_page" data-testid="bx-wealth-page">
      <header className="obolargus_page_header">
        <div>
          <h1>BX Wealth</h1>
          <p>
            Personal Blackstone private-equity and corporate-equity corpus,
            organized and loaded as an auditable portfolio.
          </p>
        </div>
        {status.data ? (
          <div className="bxw_header_badges">
            <Badge tone={status.data.corpus_present ? "success" : "warning"}>
              {status.data.corpus_present ? "Corpus available" : "Corpus missing"}
            </Badge>
            <Badge tone="neutral">
              Schema {status.data.schema_version ?? "not applied"}
            </Badge>
          </div>
        ) : null}
      </header>

      {status.isLoading ? (
        <Skeleton height="8rem" />
      ) : status.isError ? (
        <p role="alert" className="bxw_error">
          The BX Wealth status could not be loaded. Check the corpus and database
          configuration.
        </p>
      ) : status.data ? (
        <dl className="obolargus_status_grid bxw_stat_grid">
          <div>
            <dt>Corpus root</dt>
            <dd>{status.data.corpus_root}</dd>
          </div>
          <div>
            <dt>Documents</dt>
            <dd>{status.data.counts.documents}</dd>
          </div>
          <div>
            <dt>Portfolios</dt>
            <dd>{status.data.counts.portfolios}</dd>
          </div>
          <div>
            <dt>Funds</dt>
            <dd>{status.data.counts.funds}</dd>
          </div>
        </dl>
      ) : null}

      <TabPanel
        ariaLabel="BX Wealth sections"
        tabs={tabs}
        selected={tab}
        onSelect={setTab}
        className="bxw_tabs"
      />
    </div>
  );
}

export default BxWealthPage;

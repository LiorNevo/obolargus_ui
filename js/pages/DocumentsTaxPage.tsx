import { useSearchParams } from "react-router-dom";
import TabPanel from "lx_client/js/components/TabPanel";
import { usePageTitle } from "lx_client/js/navigation/usePageTitle";
import { BootstrapTab } from "./bx-wealth/BootstrapTab";
import { DocumentViewerProvider } from "./bx-wealth/DocumentViewer";
import { DocumentsTab } from "./bx-wealth/DocumentsTab";
import { MigrationStatus } from "./bx-wealth/MigrationStatus";
import { TaxTab } from "./bx-wealth/TaxTab";
import "./bx-wealth/bx-wealth.css";

const SECTIONS = [
  { key: "documents", label: "Documents", component: DocumentsTab },
  { key: "tax", label: "Tax", component: TaxTab },
  { key: "bootstrap", label: "Bootstrap", component: BootstrapTab },
  { key: "migrations", label: "Migrations", component: MigrationStatus },
] as const;

function sectionFromParam(value: string | null) {
  const found = SECTIONS.find((section) => section.key === value);
  return found?.key ?? "documents";
}

/** Renamed non-portfolio workspace: documents, tax, bootstrap, migrations. */
export function DocumentsTaxPage() {
  usePageTitle("Documents & Tax");
  const [searchParams, setSearchParams] = useSearchParams();
  const activeKey = sectionFromParam(searchParams.get("tab"));
  const selectedIndex = Math.max(
    0,
    SECTIONS.findIndex((section) => section.key === activeKey),
  );
  const ActiveSection = SECTIONS[selectedIndex]?.component;

  return (
    <div className="bxw_page" data-testid="documents-tax-page">
      <header className="bxw_header">
        <div className="bxw_header_top">
          <div className="bxw_header_text">
            <h1>Documents &amp; Tax</h1>
            <p>
              The document library, tax index, one-time bootstrap, and migration
              status.
            </p>
          </div>
        </div>
      </header>
      <DocumentViewerProvider>
        <TabPanel
          ariaLabel="Documents and tax sections"
          className="bxw_tabs"
          tabs={SECTIONS.map((section) => ({
            id: section.key,
            header: section.label,
          }))}
          selected={selectedIndex}
          onSelect={(index) => {
            const next = SECTIONS[index];
            if (!next) return;
            const params = new URLSearchParams(searchParams);
            if (next.key === "documents") params.delete("tab");
            else params.set("tab", next.key);
            setSearchParams(params, { replace: true });
          }}
          content={ActiveSection ? <ActiveSection /> : null}
        />
      </DocumentViewerProvider>
    </div>
  );
}

export default DocumentsTaxPage;

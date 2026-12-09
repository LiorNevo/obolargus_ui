import type { ComponentType } from "react";
import { DocumentsTab } from "./DocumentsTab";
import { BootstrapTab } from "./BootstrapTab";
import { MigrationStatus } from "./MigrationStatus";
import { PortfolioTab } from "./PortfolioTab";
import { TaxTab } from "./TaxTab";

/** Section keys accepted by the BX Wealth page. */
export type BxWealthSectionKey =
  | "portfolios"
  | "documents"
  | "tax"
  | "bootstrap"
  | "migrations";

/** One BX Wealth section. */
export interface BxWealthSection {
  key: BxWealthSectionKey;
  label: string;
  component: ComponentType;
}

/** Section registry used by the page shell and the tab strip. */
export const BX_WEALTH_SECTIONS: BxWealthSection[] = [
  { key: "portfolios", label: "Portfolios", component: PortfolioTab },
  { key: "documents", label: "Documents", component: DocumentsTab },
  { key: "tax", label: "Tax", component: TaxTab },
  { key: "bootstrap", label: "Bootstrap", component: BootstrapTab },
  { key: "migrations", label: "Migrations", component: MigrationStatus },
];

import type { BxWealthStatus } from "../../../types/bxWealth";

/** Stable status fixture for BX Wealth page tests and stories. */
export const bxWealthStatusFixture: BxWealthStatus = {
  corpus_root: "BX Wealth",
  corpus_present: true,
  schema_version: "0021",
  owner_scope: "primary",
  last_import_run: null,
  last_approved_dataset: null,
  counts: {
    documents: 319,
    funds: 15,
    portfolios: 22,
    contributions: 137,
    distributions: 61,
    valuations: 210,
    tax_records: 111,
  },
};

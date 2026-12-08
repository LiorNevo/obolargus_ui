import type { ComponentType } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createQueryClient } from "../../../query/client";
import type {
  DomainEntry,
  SourceCatalogEntry,
} from "../../../types/dataLoad";
import { ManualLoadModal } from "../ManualLoadModal";

const domains: DomainEntry[] = [
  {
    id: "market_data",
    label: "Market & reference data",
    loadable: true,
    unavailable_reason: null,
  },
];

const sources: SourceCatalogEntry[] = [
  {
    source_id: "stooq",
    display_name: "Stooq",
    enabled: true,
    priority: 1,
    supported_schemes: ["TICKER"],
    supported_data_domains: ["market_data"],
    selectable_for_domain: true,
    unavailable_reason: null,
  },
];

const meta = {
  title: "Pages/Data Load/Manual load modal",
  component: ManualLoadModal,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story: ComponentType) => (
      <QueryClientProvider client={createQueryClient({ retry: false })}>
        <Story />
      </QueryClientProvider>
    ),
  ],
} satisfies Meta<typeof ManualLoadModal>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Secondary manual-load task, opened from the Market data tab. */
export const Open: Story = {
  args: {
    open: true,
    onClose: () => undefined,
    domains,
    sources,
    errors: {},
    running: false,
    elapsed: 0,
    catalogError: null,
    domainsLoading: false,
    catalogLoading: false,
    requestError: null,
    onSubmit: () => undefined,
  },
};

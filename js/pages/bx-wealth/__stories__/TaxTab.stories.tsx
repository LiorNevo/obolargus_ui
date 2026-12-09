import type { Meta, StoryObj } from "@storybook/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { TaxTab } from "../TaxTab";
import { bxStoryClient } from "./storyClient";

function TaxStory() {
  return (
    <QueryClientProvider client={bxStoryClient()}>
      <TaxTab />
    </QueryClientProvider>
  );
}

const meta = {
  title: "Pages/BX Wealth/Tax",
  component: TaxTab,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof TaxTab>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Tax index with filters and key-total previews. */
export const Default: Story = { render: () => <TaxStory /> };

import type { Meta, StoryObj } from "@storybook/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { PortfolioTab } from "../PortfolioTab";
import { bxStoryClient } from "./storyClient";

function PortfolioPage({ entry }: { entry: string }) {
  return (
    <QueryClientProvider client={bxStoryClient()}>
      <MemoryRouter initialEntries={[entry]}>
        <PortfolioTab />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const meta = {
  title: "Pages/BX Wealth/Portfolios",
  component: PortfolioTab,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof PortfolioTab>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Consolidated root selected by default. */
export const Root: Story = {
  render: () => <PortfolioPage entry="/" />,
};

/** A fund with activity and a missing-period warning. */
export const Fund: Story = {
  render: () => <PortfolioPage entry="/?portfolio=brepx" />,
};

/** A corporate-equity portfolio with explicit not-reported values. */
export const CorporateEquity: Story = {
  render: () => <PortfolioPage entry="/?portfolio=bxunits" />,
};

import type { Meta, StoryObj } from "@storybook/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { BxWealthPage } from "../BxWealthPage";
import { bxStoryClient } from "../bx-wealth/__stories__/storyClient";

function Page({ entry = "/" }: { entry?: string }) {
  return (
    <QueryClientProvider client={bxStoryClient()}>
      <MemoryRouter initialEntries={[entry]}>
        <BxWealthPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const meta = {
  title: "Pages/BX Wealth",
  component: BxWealthPage,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof BxWealthPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Default portfolio workspace with the consolidated root selected. */
export const Default: Story = {
  render: () => <Page />,
};

/** A fund selected from the hierarchy. */
export const FundSelected: Story = {
  render: () => <Page entry="/?portfolio=brepx" />,
};

/** Document index. */
export const Documents: Story = {
  render: () => <Page entry="/?tab=documents" />,
};

/** Tax index. */
export const Tax: Story = {
  render: () => <Page entry="/?tab=tax" />,
};

/** One-time bootstrap and staged datasets. */
export const Bootstrap: Story = {
  render: () => <Page entry="/?tab=bootstrap" />,
};

/** Migration packages. */
export const Migrations: Story = {
  render: () => <Page entry="/?tab=migrations" />,
};

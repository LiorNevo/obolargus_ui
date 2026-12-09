import type { Meta, StoryObj } from "@storybook/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { MigrationStatus } from "../MigrationStatus";
import { queryKeys } from "../../../query/keys";
import { bxStoryClient } from "./storyClient";

function MigrationStory({ empty = false }: { empty?: boolean }) {
  const client = bxStoryClient();
  if (empty) {
    client.setQueryData(queryKeys.bxWealth.migrations(), {
      items: [],
      total: 0,
      limit: 50,
      offset: 0,
    });
  }
  return (
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <MigrationStatus />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const meta = {
  title: "Pages/BX Wealth/Migrations",
  component: MigrationStatus,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof MigrationStatus>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Migration package table. */
export const Default: Story = { render: () => <MigrationStory /> };

/** Empty package state. */
export const Empty: Story = { render: () => <MigrationStory empty /> };

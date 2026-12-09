import type { Meta, StoryObj } from "@storybook/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { BootstrapTab } from "../BootstrapTab";
import { bxStoryClient } from "./storyClient";

function BootstrapStory() {
  return (
    <QueryClientProvider client={bxStoryClient()}>
      <MemoryRouter>
        <BootstrapTab />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const meta = {
  title: "Pages/BX Wealth/Bootstrap",
  component: BootstrapTab,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof BootstrapTab>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Bootstrap scope, actions, and staged datasets. */
export const Default: Story = { render: () => <BootstrapStory /> };

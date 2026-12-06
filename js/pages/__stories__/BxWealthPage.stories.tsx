import type { Meta, StoryObj } from "@storybook/react";
import type { ComponentType } from "react";
import { MemoryRouter } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { createTestQueryClient } from "../../query/client";
import { BxWealthPage } from "../BxWealthPage";

/**
 * BX Wealth workspace. The page reads the status, hierarchy, document, tax, and
 * migration APIs; stories use an isolated query cache and the offline guard.
 */
const meta = {
  title: "Pages/BX Wealth",
  component: BxWealthPage,
  decorators: [
    (Story: ComponentType) => (
      <QueryClientProvider client={createTestQueryClient()}>
        <MemoryRouter>
          <Story />
        </MemoryRouter>
      </QueryClientProvider>
    ),
  ],
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof BxWealthPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Default BX Wealth workspace shell. */
export const Default: Story = {};

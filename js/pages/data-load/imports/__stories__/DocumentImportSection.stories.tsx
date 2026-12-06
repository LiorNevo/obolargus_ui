import type { Meta, StoryObj } from "@storybook/react";
import type { ComponentType } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createTestQueryClient } from "../../../../query/client";
import { DocumentImportSection } from "../DocumentImportSection";

const meta = {
  title: "Pages/Data Load/Document import",
  component: DocumentImportSection,
  decorators: [
    (Story: ComponentType) => (
      <QueryClientProvider client={createTestQueryClient()}>
        <Story />
      </QueryClientProvider>
    ),
  ],
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof DocumentImportSection>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Empty upload and history state. */
export const Empty: Story = {};

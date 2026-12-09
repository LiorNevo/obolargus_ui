import type { Meta, StoryObj } from "@storybook/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { DocumentsTab } from "../DocumentsTab";
import { queryKeys } from "../../../query/keys";
import { bxStoryClient } from "./storyClient";

function DocumentsStory({ empty = false }: { empty?: boolean }) {
  const client = bxStoryClient();
  if (empty) {
    client.setQueryData(queryKeys.bxWealth.documents(), {
      items: [],
      total: 0,
      limit: 50,
      offset: 0,
    });
  }
  return (
    <QueryClientProvider client={client}>
      <DocumentsTab />
    </QueryClientProvider>
  );
}

const meta = {
  title: "Pages/BX Wealth/Documents",
  component: DocumentsTab,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof DocumentsTab>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Default document index. */
export const Default: Story = { render: () => <DocumentsStory /> };

/** Empty index state. */
export const Empty: Story = { render: () => <DocumentsStory empty /> };

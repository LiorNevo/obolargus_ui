import type { Meta, StoryObj } from "@storybook/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createTestQueryClient } from "../../../query/client";
import { queryKeys } from "../../../query/keys";
import type { BxWealthDatasetDetail } from "../../../types/bxWealth";
import { DatasetReviewModal } from "../DatasetReviewModal";
import { datasetDetailFixture } from "../__fixtures__/bxWealth";

function ReviewStory({ detail }: { detail: BxWealthDatasetDetail }) {
  const client = createTestQueryClient();
  client.setQueryData(queryKeys.bxWealth.dataset("dataset-3"), detail);
  return (
    <QueryClientProvider client={client}>
      <DatasetReviewModal
        datasetId="dataset-3"
        open
        onClose={() => undefined}
        onNotify={() => undefined}
      />
    </QueryClientProvider>
  );
}

const meta = {
  title: "Pages/BX Wealth/Dataset review",
  component: DatasetReviewModal,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof DatasetReviewModal>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A draft blocked by an open blocking exception. */
export const Blocked: Story = {
  render: () => <ReviewStory detail={datasetDetailFixture} />,
};

/** An approved dataset with the next-step command. */
export const Approved: Story = {
  render: () => (
    <ReviewStory
      detail={{
        ...datasetDetailFixture,
        dataset: { ...datasetDetailFixture.dataset, status: "approved" },
        exceptions: [],
      }}
    />
  ),
};

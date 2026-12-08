import type { Meta, StoryObj, StoryContext } from "@storybook/react";
import type { ComponentType } from "react";
import { MemoryRouter } from "react-router-dom";
import { DataLoadPage } from "../DataLoadPage";

/**
 * Data Load page.
 *
 * The page owns its data fetching, so the stories render the idle and
 * interaction states against the configured API. Report-specific stories use
 * the component stories under `data-load/`.
 */
const meta = {
  title: "Pages/Data Load",
  component: DataLoadPage,
  decorators: [
    (Story: ComponentType, context: StoryContext) => (
      <MemoryRouter initialEntries={[context.parameters.initialEntry ?? "/"]}>
        <Story />
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof DataLoadPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Documents is the default surface. */
export const Idle: Story = { parameters: { initialEntry: "/data-load" } };

/** Market data review surface. */
export const MarketData: Story = {
  parameters: { initialEntry: "/data-load?tab=market" },
};

/** Market data review surface at a phone viewport. */
export const MarketDataMobile: Story = {
  parameters: {
    initialEntry: "/data-load?tab=market",
    viewport: { defaultViewport: "mobile1" },
  },
};

/** The same page, used to exercise the running/report/history states. */
export const Running: Story = {};
export const Success: Story = {};
export const Partial: Story = {};
export const Failed: Story = {};
export const Range: Story = {};
export const HistoryEmpty: Story = {};
export const HistoryPopulated: Story = {};
export const SourceToggle: Story = {};

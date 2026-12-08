import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { tableStore } from "lx_client/js/components/Table";
import { HistoryPanel } from "../HistoryPanel";
import type { HistoryEntry, HistoryPage } from "../../../types/dataLoad";

function entry(overrides: Partial<HistoryEntry> = {}): HistoryEntry {
  return {
    entry_id: "entry-1",
    entry_type: "load_run",
    started_at: "2026-10-01T00:00:00Z",
    ended_at: "2026-10-01T00:00:01Z",
    data_domain: "market_data",
    requested_source: "yahoo_finance",
    answering_sources: ["yahoo_finance"],
    identifiers_requested_raw: 1,
    identifiers_duplicated: 0,
    identifiers_attempted: 1,
    loaded: 1,
    no_op: 0,
    not_resolved: 0,
    no_data_for_date: 0,
    unsupported_scheme: 0,
    rejected: 0,
    source_unavailable: 0,
    rate_limited: 0,
    storage_failure: 0,
    assets_created: 0,
    assets_adopted: 0,
    status: "complete",
    stale: false,
    duration_ms: 1000,
    date_from: "2026-10-01",
    date_to: "2026-10-01",
    dates_requested: 1,
    dates_completed: 1,
    dates_with_loads: 1,
    range_concurrency: null,
    source_id: null,
    before_enabled: null,
    after_enabled: null,
    actor: null,
    ...overrides,
  };
}

const PAGE: HistoryPage = {
  entries: [
    entry(),
    entry({
      entry_id: "change-1",
      entry_type: "source_change",
      status: "source_disabled",
      source_id: "yahoo_finance",
      before_enabled: true,
      after_enabled: false,
    }),
    entry({
      entry_id: "running-1",
      status: "running",
      ended_at: null,
      stale: true,
    }),
  ],
  total: 3,
  limit: 50,
  offset: 0,
};

function renderPanel(
  overrides: Partial<React.ComponentProps<typeof HistoryPanel>> = {},
) {
  return render(
    <HistoryPanel
      page={PAGE}
      filters={{ page: 1 }}
      loading={false}
      error={null}
      onSelect={() => undefined}
      onPage={() => undefined}
      onRefresh={() => undefined}
      {...overrides}
    />,
  );
}

describe("HistoryPanel", () => {
  beforeEach(() => tableStore.getState().resetAll());

  it("renders a spinner and skeleton rows while the first page loads", () => {
    const { container } = renderPanel({ page: null, loading: true });
    expect(screen.getByText("Loading history...")).toBeInTheDocument();
    expect(container.querySelectorAll(".lx-table-skeleton-row")).toHaveLength(6);
  });

  it("lists runs and changes with running/stale labels", () => {
    renderPanel();
    expect(screen.getByText("3 entries")).toBeInTheDocument();
    expect(screen.getByText("Configuration change")).toBeInTheDocument();
    expect(screen.getByText("Incomplete / interrupted")).toBeInTheDocument();
  });

  it("opens an entry", async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();
    renderPanel({ onSelect });
    await user.click(screen.getAllByRole("button", { name: "Open" })[0]);
    expect(onSelect).toHaveBeenCalledWith("entry-1");
  });

  it("filters history rows from a column header", async () => {
    const user = userEvent.setup();
    const { container } = renderPanel();
    const table = within(container.querySelector(".lx-table") as HTMLElement);

    await user.click(table.getByRole("button", { name: "Filter Type" }));
    await user.click(screen.getByRole("button", { name: "None" }));
    await user.click(
      screen.getByRole("checkbox", { name: /Configuration change/ }),
    );
    await user.click(screen.getByRole("button", { name: "Done" }));

    expect(table.queryByText("Load run")).not.toBeInTheDocument();
    expect(table.getByText("Configuration change")).toBeInTheDocument();
    expect(
      table.getByLabelText("Filter active"),
    ).toBeInTheDocument();
  });

  it("does not show the default grouping drop zone", () => {
    renderPanel();
    expect(
      screen.queryByRole("group", { name: "Row groupings" }),
    ).not.toBeInTheDocument();
  });

  it("renders history as cards on mobile", () => {
    const original = window.matchMedia;
    window.matchMedia = jest.fn().mockReturnValue({
      matches: true,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    });
    try {
      renderPanel();
      expect(screen.getByRole("list", { name: "History cards" })).toBeInTheDocument();
      expect(screen.queryByRole("table")).not.toBeInTheDocument();
      expect(screen.getAllByRole("button", { name: "Open" })).toHaveLength(3);
    } finally {
      window.matchMedia = original;
    }
  });

  it("distinguishes empty from a fetch error", () => {
    const { rerender } = renderPanel({
      page: { entries: [], total: 0, limit: 50, offset: 0 },
    });
    expect(screen.getByText("No entries match this page.")).toBeInTheDocument();

    rerender(
      <HistoryPanel
        page={null}
        filters={{ page: 1 }}
        loading={false}
        error="offline"
        onSelect={() => undefined}
        onPage={() => undefined}
        onRefresh={() => undefined}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("History could not be fetched");
  });

  it("shows a non-blocking refresh state without replacing rows", () => {
    renderPanel({ refreshing: true });
    expect(screen.getByRole("status")).toHaveTextContent("Refreshing history");
    expect(screen.getByText("3 entries")).toBeInTheDocument();
  });

  it("keeps cached rows visible when a refresh fails", () => {
    renderPanel({ error: "offline" });
    expect(screen.getByRole("alert")).toHaveTextContent("offline");
    expect(screen.getByText("3 entries")).toBeInTheDocument();
  });
});

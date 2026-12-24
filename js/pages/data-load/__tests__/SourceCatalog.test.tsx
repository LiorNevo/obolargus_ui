import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SourceCatalog } from "../SourceCatalog";
import type { SourceCatalogEntry } from "../../../types/dataLoad";

const SOURCE: SourceCatalogEntry = {
  source_id: "yahoo_finance",
  display_name: "Yahoo Finance",
  enabled: true,
  priority: 1,
  supported_schemes: ["TICKER"],
  supported_data_domains: ["market_data"],
  selectable_for_domain: true,
  unavailable_reason: null,
};

describe("SourceCatalog", () => {
  it("shows disabled sources and their reason", () => {
    render(
      <SourceCatalog
        sources={[
          { ...SOURCE, enabled: false, unavailable_reason: "Source is disabled" },
        ]}
        busySourceId={null}
        onRefresh={() => undefined}
        onToggle={() => undefined}
      />,
    );
    expect(screen.getByText("disabled")).toBeInTheDocument();
    expect(screen.getByText("Source is disabled")).toBeInTheDocument();
  });

  it("confirms before toggling and warns for the last enabled source", async () => {
    const user = userEvent.setup();
    const onToggle = jest.fn();
    render(
      <SourceCatalog
        sources={[SOURCE]}
        busySourceId={null}
        onRefresh={() => undefined}
        onToggle={onToggle}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Disable Yahoo Finance" }));
    expect(screen.getByRole("status")).toHaveTextContent("last enabled source");
    await user.click(screen.getByRole("button", { name: "Confirm disable" }));
    expect(onToggle).toHaveBeenCalledWith(SOURCE, false);
  });

  it("refreshes on demand", async () => {
    const user = userEvent.setup();
    const onRefresh = jest.fn();
    render(
      <SourceCatalog
        sources={[SOURCE]}
        busySourceId={null}
        onRefresh={onRefresh}
        onToggle={() => undefined}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Refresh" }));
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it("renders shimmering rows and disables refresh while loading", () => {
    const { container } = render(
      <SourceCatalog
        sources={[]}
        busySourceId={null}
        loading
        onRefresh={() => undefined}
        onToggle={() => undefined}
      />,
    );
    expect(screen.getByRole("button", { name: "Refresh" })).toBeDisabled();
    expect(container.querySelectorAll(".lx-table-skeleton-row")).toHaveLength(5);
    expect(container.querySelectorAll(".lx_client_skeleton").length).toBeGreaterThan(0);
  });

  it("shows a non-blocking refresh state without replacing rows", () => {
    render(
      <SourceCatalog
        sources={[SOURCE]}
        busySourceId={null}
        refreshing
        onRefresh={() => undefined}
        onToggle={() => undefined}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Refreshing sources");
    expect(screen.getAllByText("Yahoo Finance").length).toBeGreaterThan(0);
  });
});

describe("SourceCatalog connection controls", () => {
  it("shows Charles Schwab connection state and primary-owner controls", async () => {
    const user = userEvent.setup();
    const onConnectionAction = jest.fn();
    const schwab: SourceCatalogEntry = {
      ...SOURCE,
      source_id: "charles_schwab",
      display_name: "Charles Schwab",
      priority: 5,
      connection: {
        state: "reconnect_required",
        access_token_expires_at: null,
        refresh_token_expires_at: null,
        message: "Reconnect required",
      },
    };
    render(
      <SourceCatalog
        sources={[schwab]}
        busySourceId={null}
        onRefresh={() => undefined}
        onToggle={() => undefined}
        isPrimaryOwner
        onConnectionAction={onConnectionAction}
      />,
    );
    expect(screen.getAllByText("Reconnect required").length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: "Reconnect" }));
    expect(onConnectionAction).toHaveBeenCalledWith(schwab);
  });

  it("hides connection controls for non-primary owners", () => {
    const schwab: SourceCatalogEntry = {
      ...SOURCE,
      source_id: "charles_schwab",
      display_name: "Charles Schwab",
      connection: {
        state: "not_connected",
        access_token_expires_at: null,
        refresh_token_expires_at: null,
        message: "Authorization required",
      },
    };
    render(
      <SourceCatalog
        sources={[schwab]}
        busySourceId={null}
        onRefresh={() => undefined}
        onToggle={() => undefined}
        isPrimaryOwner={false}
        onConnectionAction={() => undefined}
      />,
    );
    expect(screen.getByText("Not connected")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Connect" })).not.toBeInTheDocument();
  });
});

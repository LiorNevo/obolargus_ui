import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SourceSummary } from "../SourceSummary";
import type { SourceCatalogEntry } from "../../../types/dataLoad";

const source: SourceCatalogEntry = {
  source_id: "stooq",
  display_name: "Stooq",
  enabled: true,
  priority: 1,
  supported_schemes: ["TICKER"],
  supported_data_domains: ["market_data"],
  selectable_for_domain: true,
  unavailable_reason: null,
};

describe("SourceSummary", () => {
  it("shows enabled state and opens the full catalog", async () => {
    const user = userEvent.setup();
    render(
      <SourceSummary
        sources={[source]}
        busySourceId={null}
        onRefresh={() => undefined}
        onToggle={() => undefined}
      />,
    );

    expect(screen.getByText("1 of 1 enabled")).toBeInTheDocument();
    expect(screen.getByText("Stooq")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Manage sources" }));
    expect(
      screen.getByRole("dialog", { name: "Manage sources" }),
    ).toBeInTheDocument();
  });
});

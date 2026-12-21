import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import * as api from "../../../api/bxWealth";
import { PortfolioDetail } from "../PortfolioDetail";
import {
  brepXDetailFixture,
  bxUnitsDetailFixture,
} from "../__fixtures__/bxWealth";

jest.mock("../../../api/bxWealth");

const mocked = api as jest.Mocked<typeof api>;

describe("PortfolioDetail", () => {
  it("shows summary values, missing periods, and activity", () => {
    render(<PortfolioDetail detail={brepXDetailFixture} />);
    expect(screen.getByRole("heading", { name: "BREP X" })).toBeInTheDocument();
    expect(screen.getAllByText("$18,400,000.00").length).toBeGreaterThan(0);
    expect(screen.getByText("2026-Q1")).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: /Open valuation 2026-09-30 source at page 2/i,
      }),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Activity"), {
      target: { value: "contributions" },
    });
    expect(screen.getByText("$2,500,000.00")).toBeInTheDocument();
    expect(screen.getByText("Capital call")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Activity"), {
      target: { value: "distributions" },
    });
    expect(screen.getByText("$640,000.00")).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: /Open distribution 2026-08-27 source at page 4/i,
      }),
    ).toBeInTheDocument();
  });

  it("reports partial coverage without zero-filling the value", () => {
    render(
      <PortfolioDetail
        detail={{
          ...bxUnitsDetailFixture,
          summary: {
            ...bxUnitsDetailFixture.summary,
            value: null,
            coverage: "partial",
            components: [],
            unpriced: ["missing-asset"],
            unpriced_names: ["Missing asset"],
          },
        }}
      />,
    );
    expect(screen.getByText("Partial valuation")).toBeInTheDocument();
    expect(screen.getByText(/Missing asset/)).toBeInTheDocument();
    expect(screen.getAllByText("Not reported").length).toBeGreaterThan(0);
  });

  it("moves a position or portion to another portfolio", async () => {
    jest.resetAllMocks();
    mocked.transferPosition.mockResolvedValue({ event_id: "event-1" });
    render(
      <PortfolioDetail
        detail={brepXDetailFixture}
        targets={[
          { id: "root", name: "BX Wealth" },
          { id: "other", name: "Other portfolio" },
        ]}
      />,
    );
    const move = screen.getByRole("button", { name: "Move" });
    expect(move).toBeDisabled();
    fireEvent.change(screen.getByLabelText("To portfolio"), {
      target: { value: "other" },
    });
    fireEvent.change(screen.getByLabelText("Asset id"), {
      target: { value: "asset-1" },
    });
    fireEvent.change(screen.getByLabelText("Quantity (may be a portion)"), {
      target: { value: "0.5" },
    });
    fireEvent.change(screen.getByLabelText("Effective date"), {
      target: { value: "2026-03-01" },
    });
    expect(move).toBeEnabled();
    fireEvent.click(move);
    await waitFor(() =>
      expect(mocked.transferPosition).toHaveBeenCalledWith("brepx", {
        asset_id: "asset-1",
        to_portfolio_id: "other",
        quantity: "0.5",
        effective_date: "2026-03-01",
      }),
    );
    expect(await screen.findByText("Position moved.")).toBeInTheDocument();
    expect(screen.getByLabelText("Quantity (may be a portion)")).toHaveValue(
      "",
    );

    mocked.transferPosition.mockRejectedValueOnce(new Error("self transfer"));
    fireEvent.change(screen.getByLabelText("Quantity (may be a portion)"), {
      target: { value: "0.25" },
    });
    fireEvent.click(move);
    expect(
      await screen.findByText("The position movement was rejected."),
    ).toBeInTheDocument();
  });

  it("names missing monetary values explicitly", () => {
    render(<PortfolioDetail detail={bxUnitsDetailFixture} />);
    expect(screen.getAllByText("Not reported").length).toBeGreaterThan(0);
    expect(screen.getByText("Value")).toBeInTheDocument();
    expect(screen.getByText("$331,370.00")).toBeInTheDocument();
    expect(
      screen.getByText("No valuations recorded for this portfolio."),
    ).toBeInTheDocument();
  });
});

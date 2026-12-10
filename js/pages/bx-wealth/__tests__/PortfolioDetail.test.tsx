import { fireEvent, render, screen } from "@testing-library/react";
import { PortfolioDetail } from "../PortfolioDetail";
import {
  brepXDetailFixture,
  bxUnitsDetailFixture,
} from "../__fixtures__/bxWealth";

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

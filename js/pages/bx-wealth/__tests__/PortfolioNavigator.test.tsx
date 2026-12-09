import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { PortfolioNavigator } from "../PortfolioNavigator";
import { hierarchyFixture } from "../__fixtures__/bxWealth";

function renderNavigator(selectedId = "root") {
  return render(
    <MemoryRouter initialEntries={[`/?portfolio=${selectedId}`]}>
      <PortfolioNavigator
        root={hierarchyFixture.root!}
        selectedId={selectedId}
        asOf={hierarchyFixture.as_of_date}
      />
    </MemoryRouter>,
  );
}

describe("PortfolioNavigator", () => {
  it("shows the hierarchy, expands strategies, and links to a fund", () => {
    renderNavigator();
    expect(screen.getByText("BX Wealth")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /BX Wealth/ })).toHaveAttribute(
      "aria-current",
      "true",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Expand Real Estate" }),
    );
    const fund = screen.getByRole("link", { name: /BREP X/ });
    expect(fund.getAttribute("href")).toContain("portfolio=brepx");
    expect(fund).not.toHaveAttribute("aria-current");
  });

  it("filters the hierarchy by name or fund code", () => {
    renderNavigator("brepx");
    fireEvent.change(screen.getByLabelText("Find portfolio"), {
      target: { value: "BREP X" },
    });
    expect(screen.getByRole("link", { name: /BREP X/ })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(screen.queryByRole("link", { name: /BXG/ })).not.toBeInTheDocument();
  });

  it("shows an empty state when nothing matches", () => {
    renderNavigator();
    fireEvent.change(screen.getByLabelText("Find portfolio"), {
      target: { value: "no such fund" },
    });
    expect(screen.getByText(/No portfolio matches/)).toBeInTheDocument();
  });
});

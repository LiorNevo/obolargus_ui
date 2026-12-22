import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { LegacyPortfoliosRedirect } from "../../pages/LegacyPortfoliosRedirect";

function LocationDisplay() {
  const location = useLocation();
  return (
    <div data-testid="location">
      {location.pathname}
      {location.search}
    </div>
  );
}

function renderAt(entry: string) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/portfolios" element={<LegacyPortfoliosRedirect />} />
        <Route path="/" element={<div>Dashboard destination</div>} />
        <Route path="/documents" element={<div>Documents destination</div>} />
      </Routes>
      <LocationDisplay />
    </MemoryRouter>,
  );
}

describe("LegacyPortfoliosRedirect", () => {
  it.each(["documents", "tax", "bootstrap", "migrations"])(
    "redirects legacy tab=%s to Documents & Tax preserving other params",
    async (tab) => {
      renderAt(`/portfolios?tab=${tab}&foo=bar`);
      await waitFor(() =>
        expect(screen.getByTestId("location")).toHaveTextContent(
          `/documents?tab=${tab}&foo=bar`,
        ),
      );
      expect(screen.getByText("Documents destination")).toBeInTheDocument();
    },
  );

  it("sends old portfolio deep links to the dashboard preserving caveats", async () => {
    renderAt(
      "/portfolios?portfolio=lian-ira&as_of=2026-08-15&known_as_of=2026-08-16",
    );
    await waitFor(() =>
      expect(screen.getByTestId("location")).toHaveTextContent(
        "/?portfolio=lian-ira&as_of=2026-08-15&known_as_of=2026-08-16",
      ),
    );
    expect(screen.getByText("Dashboard destination")).toBeInTheDocument();
  });

  it("sends bare /portfolios to the dashboard", async () => {
    renderAt("/portfolios");
    await waitFor(() =>
      expect(screen.getByTestId("location")).toHaveTextContent("/"),
    );
  });
});

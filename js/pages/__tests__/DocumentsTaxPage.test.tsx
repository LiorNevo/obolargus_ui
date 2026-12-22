import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { DocumentsTaxPage } from "../DocumentsTaxPage";

jest.mock("../bx-wealth/DocumentsTab", () => ({
  DocumentsTab: () => <div>Documents section content</div>,
}));
jest.mock("../bx-wealth/TaxTab", () => ({
  TaxTab: () => <div>Tax section content</div>,
}));
jest.mock("../bx-wealth/BootstrapTab", () => ({
  BootstrapTab: () => <div>Bootstrap section content</div>,
}));
jest.mock("../bx-wealth/MigrationStatus", () => ({
  MigrationStatus: () => <div>Migration section content</div>,
}));
jest.mock("../bx-wealth/DocumentViewer", () => ({
  DocumentViewerProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}));

function LocationDisplay() {
  const location = useLocation();
  return <div data-testid="docs-location">{location.pathname}{location.search}</div>;
}

function renderPage(entry: string) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/documents" element={<DocumentsTaxPage />} />
      </Routes>
      <LocationDisplay />
    </MemoryRouter>,
  );
}

describe("DocumentsTaxPage", () => {
  it("defaults to Documents and exposes all four sections", () => {
    renderPage("/documents");
    expect(screen.getByRole("heading", { level: 1, name: "Documents & Tax" })).toBeInTheDocument();
    expect(screen.getByText("Documents section content")).toBeInTheDocument();
    for (const label of ["Documents", "Tax", "Bootstrap", "Migrations"]) {
      expect(screen.getByRole("tab", { name: label })).toBeInTheDocument();
    }
    expect(screen.queryByText(/BX Wealth/)).not.toBeInTheDocument();
  });

  it("selects sections from ?tab= and updates the URL on tab changes", () => {
    renderPage("/documents?tab=tax");
    expect(screen.getByText("Tax section content")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Bootstrap" }));
    expect(screen.getByText("Bootstrap section content")).toBeInTheDocument();
    expect(screen.getByTestId("docs-location")).toHaveTextContent(
      "/documents?tab=bootstrap",
    );

    fireEvent.click(screen.getByRole("tab", { name: "Migrations" }));
    expect(screen.getByText("Migration section content")).toBeInTheDocument();
    expect(screen.getByTestId("docs-location")).toHaveTextContent(
      "/documents?tab=migrations",
    );

    fireEvent.click(screen.getByRole("tab", { name: "Documents" }));
    expect(screen.getByText("Documents section content")).toBeInTheDocument();
    expect(screen.getByTestId("docs-location")).toHaveTextContent("/documents");
  });

  it("ignores unknown tab values by falling back to Documents", () => {
    renderPage("/documents?tab=unknown");
    expect(screen.getByText("Documents section content")).toBeInTheDocument();
  });
});

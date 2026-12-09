import { fireEvent, screen } from "@testing-library/react";
import * as api from "../../../api/bxWealth";
import { renderWithQueryClient } from "../../../query/testUtils";
import { TaxTab } from "../TaxTab";
import { taxFixtures } from "../__fixtures__/bxWealth";

jest.mock("../../../api/bxWealth");

const mocked = api as jest.Mocked<typeof api>;

beforeEach(() => {
  jest.resetAllMocks();
  mocked.fetchBxWealthTax.mockResolvedValue({
    items: taxFixtures,
    total: 111,
    limit: 50,
    offset: 0,
  });
});

describe("TaxTab", () => {
  it("filters by year and fund, then opens the full record", async () => {
    renderWithQueryClient(<TaxTab />);
    expect(await screen.findByText("4 of 4 tax records")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Year"), {
      target: { value: "2025" },
    });
    expect(
      await screen.findByText("2 of 4 tax records match these filters"),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Fund"), {
      target: { value: "BCP IX" },
    });
    expect(
      await screen.findByText("1 of 4 tax records match these filters"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "View" }));
    expect(screen.getByText("Tax record · 2025")).toBeInTheDocument();
    expect(screen.getAllByText("Ordinary business income").length).toBeGreaterThan(0);
    expect(screen.getAllByText("$182,400.00").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByText("Tax record · 2025")).not.toBeInTheDocument();
  });

  it("clears filters and shows an error state", async () => {
    const { unmount } = renderWithQueryClient(<TaxTab />);
    await screen.findByText("4 of 4 tax records");
    fireEvent.change(screen.getByLabelText("Jurisdiction"), {
      target: { value: "state" },
    });
    expect(
      await screen.findByText("2 of 4 tax records match these filters"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(await screen.findByText("4 of 4 tax records")).toBeInTheDocument();
    unmount();

    mocked.fetchBxWealthTax.mockRejectedValue(new Error("offline"));
    renderWithQueryClient(<TaxTab />);
    expect(
      await screen.findByText("Tax index unavailable"),
    ).toBeInTheDocument();
  });
});

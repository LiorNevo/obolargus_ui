import { fireEvent, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { TaxRecordModal } from "../TaxRecordModal";
import { taxFixtures } from "../__fixtures__/bxWealth";

describe("TaxRecordModal", () => {
  it("shows every key total, the form metadata, and the source", async () => {
    const onClose = jest.fn();
    render(
      <TaxRecordModal record={taxFixtures[0]} open onClose={onClose} />,
    );
    expect(screen.getByText("Tax record · 2025")).toBeInTheDocument();
    expect(screen.getByText("K-1")).toBeInTheDocument();
    expect(screen.getByText("Federal")).toBeInTheDocument();
    expect(screen.getByText("Ordinary business income")).toBeInTheDocument();
    expect(screen.getByText("Section 199a deduction")).toBeInTheDocument();
    expect(screen.getAllByText("$182,400.00").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("button", {
        name: /Open tax record 2025 source at page 6/i,
      }),
    ).toBeInTheDocument();
    const results = await axe(document.body);
    expect(results).toHaveNoViolations();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalled();
  });
});

import { render, screen } from "@testing-library/react";
import { ExceptionList } from "../bx-wealth/ExceptionList";
import { familyLabel, formatDate, formatMoney } from "../bx-wealth/format";

describe("BX Wealth formatting and exceptions", () => {
  it("formats money, dates, and family labels", () => {
    expect(formatMoney(null)).toBe("—");
    expect(formatMoney("")).toBe("—");
    expect(formatMoney("not-a-number")).toBe("not-a-number");
    expect(formatMoney("280720")).toBe("$280,720.00");
    expect(formatDate(null)).toBe("—");
    expect(formatDate("not-a-date")).toBe("not-a-date");
    expect(formatDate("2026-09-30")).toContain("2026");
    expect(familyLabel("schedule_k1")).toBe("schedule k1");
  });

  it("shows every exception severity and the empty state", () => {
    const { rerender } = render(<ExceptionList exceptions={[]} />);
    expect(screen.getByText("No staging exceptions.")).toBeInTheDocument();
    rerender(
      <ExceptionList
        exceptions={[
          {
            id: "one",
            severity: "blocking",
            kind: "missing_value",
            message: "blocking issue",
            document_key: "doc-1",
            status: "open",
          },
          {
            id: "two",
            severity: "warning",
            kind: "rounding",
            message: "warning issue",
            document_key: null,
            status: "open",
          },
          {
            id: "three",
            severity: "info",
            kind: "note",
            message: "info issue",
            document_key: null,
            status: "open",
          },
        ]}
      />,
    );
    expect(screen.getByText("missing value")).toBeInTheDocument();
    expect(screen.getByText("doc-1")).toBeInTheDocument();
    expect(screen.getAllByText("dataset")).toHaveLength(2);
    expect(screen.getByText("warning issue")).toBeInTheDocument();
    expect(screen.getByText("info issue")).toBeInTheDocument();
  });
});

import {
  familyLabel,
  formatBytes,
  formatCount,
  formatDate,
  formatDateTime,
  formatMoney,
  formatMoneyOrNotReported,
  humanizeLabel,
} from "../format";

describe("BX Wealth formatting", () => {
  it("formats money and preserves invalid raw values", () => {
    expect(formatMoney("2500000")).toBe("$2,500,000.00");
    expect(formatMoney(1234.5)).toBe("$1,234.50");
    expect(formatMoney(null)).toBe("—");
    expect(formatMoney("not-a-number")).toBe("not-a-number");
    expect(formatMoneyOrNotReported(null)).toBe("Not reported");
  });

  it("formats counts, dates, timestamps, and sizes", () => {
    expect(formatCount(1234)).toBe("1,234");
    expect(formatDate("2026-09-30")).toBe("Sep 30, 2026");
    expect(formatDate("not-a-date")).toBe("not-a-date");
    expect(formatDateTime("2026-11-18T14:22:09Z")).toBe(
      "Nov 18, 2026, 2:22 PM",
    );
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(2.5 * 1024 * 1024)).toBe("2.5 MB");
  });

  it("humanizes machine labels and family names", () => {
    expect(humanizeLabel("capital_call")).toBe("Capital call");
    expect(humanizeLabel("schedule_k1")).toBe("Schedule K-1");
    expect(humanizeLabel("ptet")).toBe("PTET");
    expect(humanizeLabel("ytd_summary")).toBe("YTD summary");
    expect(humanizeLabel("bx")).toBe("BX");
    expect(humanizeLabel("corporate_equity")).toBe("Corporate equity");
    expect(familyLabel("investor_statement")).toBe("Investor statement");
  });
});

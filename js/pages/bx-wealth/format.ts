/** Formatting helpers for the BX Wealth workspace. */

const moneyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "UTC",
});

const countFormatter = new Intl.NumberFormat("en-US");

const ACRONYMS = new Set(["bx", "k1", "ptet", "ytd"]);

const LABEL_OVERRIDES: Record<string, string> = {
  k1: "K-1",
  schedule_k1: "Schedule K-1",
  ptet: "PTET",
  ytd: "YTD",
  ytd_summary: "YTD summary",
  bx: "BX",
  bx_equity: "BX equity",
  capital_call: "Capital call",
  investor_statement: "Investor statement",
  equity_statement: "Equity statement",
  corporate_equity: "Corporate equity",
  real_estate: "Real estate",
  private_credit: "Private credit",
  private_equity: "Private equity",
  return_of_capital: "Return of capital",
  amount_type: "Amount type",
};

function numeric(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed =
    typeof value === "number"
      ? value
      : Number(String(value).replaceAll(",", "").trim());
  return Number.isFinite(parsed) ? parsed : null;
}

/** Format a nullable decimal string as US dollars. */
export function formatMoney(
  value: string | number | null | undefined,
  placeholder = "—",
): string {
  const parsed = numeric(value);
  if (parsed === null) {
    return value === null || value === undefined || value === ""
      ? placeholder
      : String(value);
  }
  return moneyFormatter.format(parsed);
}

/** Format a summary monetary value, naming missing data explicitly. */
export function formatMoneyOrNotReported(
  value: string | number | null | undefined,
): string {
  return formatMoney(value, "Not reported");
}

/** Format a nullable count with grouping separators. */
export function formatCount(value: number | null | undefined): string {
  return value === null || value === undefined || !Number.isFinite(value)
    ? "—"
    : countFormatter.format(value);
}

/** Format an ISO date as a short human date. */
export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return dateFormatter.format(date);
}

/** Format an ISO timestamp as a short human date and time. */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return dateTimeFormatter.format(date);
}

/** Format a byte count as KB or MB. */
export function formatBytes(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

/** Convert an API enum or machine label to a human-readable label. */
export function humanizeLabel(value: string): string {
  const key = value.trim().toLowerCase();
  if (!key) return "—";
  const override = LABEL_OVERRIDES[key];
  if (override) return override;
  const words = key.split("_");
  return words
    .map((word, index) => {
      if (ACRONYMS.has(word)) return word.toUpperCase();
      return index === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word;
    })
    .join(" ");
}

/** Convert an API family name to a label. */
export function familyLabel(value: string): string {
  return humanizeLabel(value);
}

import { Badge } from "lx_client/js/components/Badge";
import type { BxWealthException } from "../../types/bxWealth";

/** Staging exception list shown before approval. */
export function ExceptionList({ exceptions }: { exceptions: BxWealthException[] }) {
  if (exceptions.length === 0) {
    return <p className="bxw_muted">No staging exceptions.</p>;
  }
  return (
    <ul className="bxw_exception_list">
      {exceptions.map((exception) => (
        <li key={exception.id}>
          <Badge
            tone={
              exception.severity === "blocking"
                ? "danger"
                : exception.severity === "warning"
                  ? "warning"
                  : "info"
            }
          >
            {exception.severity}
          </Badge>
          <span>{exception.kind.replaceAll("_", " ")}</span>
          <span className="bxw_muted">{exception.message}</span>
          <code>{exception.document_key ?? "dataset"}</code>
        </li>
      ))}
    </ul>
  );
}

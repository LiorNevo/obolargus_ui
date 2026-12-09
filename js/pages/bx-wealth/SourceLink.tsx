import { Button } from "lx_client/js/components/Button";
import { useDocumentViewer } from "./DocumentViewer";

/** Opens a source document in the shared in-app viewer. */
export function SourceLink({
  documentId,
  page,
  label,
}: {
  documentId: string;
  page: number;
  label: string;
}) {
  const { openDocument } = useDocumentViewer();
  if (!documentId) return <span className="bxw_muted">Source unavailable</span>;
  return (
    <Button
      variant="ghost"
      className="bxw_source_link"
      aria-label={
        page > 0
          ? `Open ${label} source at page ${page}`
          : `Open ${label} source`
      }
      onClick={() =>
        openDocument({
          documentId,
          title: label,
          page,
        })
      }
    >
      Source
    </Button>
  );
}

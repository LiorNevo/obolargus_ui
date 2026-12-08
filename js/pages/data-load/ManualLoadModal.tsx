import { useEffect } from "react";
import { Modal } from "lx_client/js/components/Modal";
import { Button } from "lx_client/js/components/Button";
import type {
  DomainEntry,
  SourceCatalogEntry,
} from "../../types/dataLoad";
import { LoadPanel } from "./LoadPanel";

/** Props for the exceptional manual-load task. */
export interface ManualLoadModalProps {
  open: boolean;
  onClose: () => void;
  domains: DomainEntry[];
  sources: SourceCatalogEntry[];
  errors: Record<string, string[]>;
  running: boolean;
  elapsed: number;
  catalogError: string | null;
  domainsLoading: boolean;
  catalogLoading: boolean;
  requestError?: string | null;
  onSubmit: () => void;
}

/**
 * Secondary manual-load task. Scheduled workflows remain the default path.
 *
 * The modal closes as soon as a run starts so the page can show progress or
 * the report without leaving the dialog in front of it.
 */
export function ManualLoadModal({
  open,
  onClose,
  domains,
  sources,
  errors,
  running,
  elapsed,
  catalogError,
  domainsLoading,
  catalogLoading,
  requestError,
  onSubmit,
}: ManualLoadModalProps) {
  useEffect(() => {
    if (open && running) onClose();
  }, [open, onClose, running]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Run manual load"
      className="obolargus_manual_load_modal"
      footer={
        <div className="obolargus_manual_load_footer">
          <Button type="button" onClick={onClose}>
            Close
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={onSubmit}
            disabled={running}
          >
            {running ? "Loading…" : "Load data"}
          </Button>
        </div>
      }
    >
      <p className="obolargus_form_note">
        Scheduled loads are managed through automation workflows. Use this form
        only when a run must be started by hand.
      </p>
      {requestError ? (
        <div className="obolargus_alert" role="alert">
          <p>Load failed: {requestError}</p>
        </div>
      ) : null}
      <LoadPanel
        domains={domains}
        sources={sources}
        errors={errors}
        running={running}
        catalogError={catalogError}
        domainsLoading={domainsLoading}
        catalogLoading={catalogLoading}
        onSubmit={onSubmit}
      />
      {running ? <p role="status">Running… {elapsed}s</p> : null}
    </Modal>
  );
}

export default ManualLoadModal;

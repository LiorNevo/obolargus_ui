import { Modal } from "lx_client/js/components/Modal";
import { Skeleton } from "lx_client/js/components/Skeleton";
import Loading from "lx_client/js/components/Loading";
import type { HistoryDetail as HistoryDetailType } from "../../types/dataLoad";
import { HistoryDetail } from "./HistoryDetail";

/** Props for the run-detail dialog. */
export interface RunDetailModalProps {
  open: boolean;
  loading: boolean;
  error: string | null;
  detail: HistoryDetailType | null;
  onClose: () => void;
}

/** Review a scheduled or manual run without leaving the history list. */
export function RunDetailModal({
  open,
  loading,
  error,
  detail,
  onClose,
}: RunDetailModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Run detail"
      className="obolargus_run_detail_modal"
    >
      {error ? <p role="alert">History detail failed: {error}</p> : null}
      {loading && !detail ? (
        <div className="obolargus_loading_block" aria-busy="true">
          <Loading compact label="Loading history detail..." />
          <Skeleton width="35%" height="1.25rem" />
          <Skeleton lines={4} />
        </div>
      ) : null}
      {detail ? <HistoryDetail detail={detail} /> : null}
    </Modal>
  );
}

export default RunDetailModal;

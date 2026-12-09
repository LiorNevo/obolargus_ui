import { useEffect, useState } from "react";
import { Alert } from "lx_client/js/components/Alert";
import { Badge } from "lx_client/js/components/Badge";
import { Button } from "lx_client/js/components/Button";
import { CodeBlock } from "lx_client/js/components/CodeBlock";
import { MetricGrid } from "lx_client/js/components/MetricGrid";
import { Modal } from "lx_client/js/components/Modal";
import { Skeleton } from "lx_client/js/components/Skeleton";
import type { ToastTone } from "lx_client/js/components/Toast";
import {
  useApproveBxWealthDatasetMutation,
  useBxWealthDatasetQuery,
} from "../../query/bxWealthQueries";
import type {
  BxWealthDatasetDetail,
  BxWealthException,
} from "../../types/bxWealth";
import { formatDateTime, formatMoney, humanizeLabel } from "./format";

export type Notify = (
  tone: ToastTone,
  title: string,
  message: string,
) => void;

function migrationCommand(datasetId: string): string {
  return `obolargus-cli bx-wealth migrations generate --dataset ${datasetId} --out bx_wealth_migrations --recipient age1...`;
}

function apiStatus(error: unknown): number | null {
  if (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof (error as { status?: unknown }).status === "number"
  ) {
    return (error as { status: number }).status;
  }
  return null;
}

function blockingCount(exceptions: BxWealthException[]): number {
  return exceptions.filter(
    (exception) =>
      exception.severity === "blocking" && exception.status === "open",
  ).length;
}

function scalarTotals(
  totals: Record<string, unknown>,
): Array<{ label: string; value: string }> {
  return Object.entries(totals)
    .filter(
      ([, value]) =>
        value !== null && value !== undefined && typeof value !== "object",
    )
    .map(([label, value]) => ({
      label: humanizeLabel(label),
      value: formatMoney(String(value)),
    }));
}

function Exceptions({ exceptions }: { exceptions: BxWealthException[] }) {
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
          <span className="bxw_exception_kind">
            {humanizeLabel(exception.kind)}
          </span>
          <span className="bxw_exception_message">{exception.message}</span>
          <code className="bxw_exception_key">
            {exception.document_key ?? "dataset"}
          </code>
        </li>
      ))}
    </ul>
  );
}

function ReviewBody({
  detail,
  canApprove,
  blocking,
  command,
  onCopy,
}: {
  detail: BxWealthDatasetDetail;
  canApprove: boolean;
  blocking: number;
  command: string | null;
  onCopy: () => void;
}) {
  const approved = detail.dataset.status === "approved";
  return (
    <div className="bxw_modal_body">
      <MetricGrid
        ariaLabel="Dataset summary"
        items={[
          { label: "Version", value: `v${detail.dataset.version}` },
          {
            label: "Status",
            value: <Badge tone={approved ? "success" : "info"}>{humanizeLabel(detail.dataset.status)}</Badge>,
          },
          {
            label: "Records",
            value: String(
              Object.values(detail.record_counts).reduce(
                (total, count) => total + count,
                0,
              ),
            ),
          },
          {
            label: "Created",
            value: formatDateTime(detail.dataset.created_at),
          },
        ]}
      />

      {scalarTotals(detail.dataset.totals).length > 0 ? (
        <section aria-label="Dataset totals">
          <h3>Totals</h3>
          <MetricGrid
            ariaLabel="Dataset totals"
            items={scalarTotals(detail.dataset.totals)}
          />
        </section>
      ) : null}

      <section aria-label="Record counts">
        <h3>Records</h3>
        <MetricGrid
          ariaLabel="Dataset record counts"
          items={Object.entries(detail.record_counts).map(([label, count]) => ({
            label: humanizeLabel(label),
            value: String(count),
          }))}
        />
      </section>

      {approved ? (
        <Alert tone="success" title="Dataset approved">
          Generate the encrypted seed package with the command below.
        </Alert>
      ) : blocking > 0 ? (
        <Alert tone="error" title="Approval blocked">
          {blocking} blocking exception{blocking === 1 ? "" : "s"} must be
          resolved before this dataset can be approved.
        </Alert>
      ) : null}

      <section aria-label="Staging exceptions">
        <h3>Exceptions</h3>
        <Exceptions exceptions={detail.exceptions} />
      </section>

      {approved || command ? (
        <section aria-label="Next step">
          <h3>Next step</h3>
          <CodeBlock ariaLabel="Migration generation command">
            {command ?? migrationCommand(detail.dataset.id)}
          </CodeBlock>
          <Button variant="secondary" onClick={onCopy}>
            Copy command
          </Button>
        </section>
      ) : null}

      {!approved && !canApprove ? (
        <p className="bxw_muted">
          Approval is unavailable until the dataset is a draft with no open
          blocking exceptions.
        </p>
      ) : null}
    </div>
  );
}

/** Focused review and approval for one staged dataset. */
export function DatasetReviewModal({
  datasetId,
  open,
  onClose,
  onNotify,
}: {
  datasetId: string | null;
  open: boolean;
  onClose: () => void;
  onNotify: Notify;
}) {
  const detail = useBxWealthDatasetQuery(open ? datasetId : null);
  const approve = useApproveBxWealthDatasetMutation();
  const [command, setCommand] = useState<string | null>(null);
  const [approvalError, setApprovalError] = useState<string | null>(null);

  useEffect(() => {
    setCommand(null);
    setApprovalError(null);
  }, [datasetId, open]);

  if (!open) return null;

  const data = detail.data;
  const blocking = data ? blockingCount(data.exceptions) : 0;
  const canApprove = Boolean(
    data &&
      data.can_approve &&
      data.dataset.status === "draft" &&
      blocking === 0,
  );
  const copy = async () => {
    const text = command ?? (data ? migrationCommand(data.dataset.id) : "");
    try {
      if (!text || !navigator.clipboard?.writeText) {
        throw new Error("Clipboard unavailable");
      }
      await navigator.clipboard.writeText(text);
      onNotify("success", "Copied", "The migration command was copied.");
    } catch {
      onNotify("error", "Copy failed", "Copy the command manually.");
    }
  };

  const approveNow = () => {
    if (!data) return;
    setApprovalError(null);
    approve.mutate(
      {
        datasetId: data.dataset.id,
        expectedVersion: data.dataset.version,
      },
      {
        onSuccess: (result) => {
          setCommand(result.migration_command);
          onNotify("success", "Dataset approved", "The dataset is now approved.");
          void detail.refetch();
        },
        onError: (error) => {
          const message =
            error instanceof Error ? error.message : "Approval failed.";
          if (apiStatus(error) === 409) {
            setApprovalError(
              "This dataset changed since you opened it. Review the latest version and try again.",
            );
            void detail.refetch();
          } else if (apiStatus(error) === 422) {
            setApprovalError(message);
            void detail.refetch();
          } else {
            setApprovalError(message);
          }
        },
      },
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Review staged dataset"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {data && data.dataset.status === "draft" ? (
            <Button
              variant="primary"
              onClick={approveNow}
              disabled={!canApprove || approve.isPending}
              title={
                canApprove
                  ? "Approve the reviewed dataset"
                  : "Resolve blocking exceptions before approval"
              }
            >
              {approve.isPending ? "Approving…" : "Approve dataset"}
            </Button>
          ) : null}
        </>
      }
    >
      {detail.isPending && !data ? (
        <div className="bxw_modal_body" aria-busy="true">
          <Skeleton height="2rem" width="40%" />
          <Skeleton lines={4} height="1.5rem" />
          <Skeleton height="8rem" />
        </div>
      ) : detail.isError ? (
        <Alert
          tone="error"
          title="Dataset unavailable"
          action={
            <Button variant="secondary" onClick={() => void detail.refetch()}>
              Retry
            </Button>
          }
        >
          {detail.error instanceof Error
            ? detail.error.message
            : "The staged dataset could not be loaded."}
        </Alert>
      ) : data ? (
        <>
          {approvalError ? (
            <Alert tone="error" title="Approval failed">
              {approvalError}
            </Alert>
          ) : null}
          <ReviewBody
            detail={data}
            canApprove={canApprove}
            blocking={blocking}
            command={command}
            onCopy={() => void copy()}
          />
        </>
      ) : null}
    </Modal>
  );
}

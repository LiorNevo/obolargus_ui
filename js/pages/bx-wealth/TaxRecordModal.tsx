import { Button } from "lx_client/js/components/Button";
import { MetricGrid } from "lx_client/js/components/MetricGrid";
import { Modal } from "lx_client/js/components/Modal";
import type { BxWealthTaxRecord } from "../../types/bxWealth";
import { formatMoney, humanizeLabel } from "./format";
import { SourceLink } from "./SourceLink";

/** Full key totals and source for one tax record. */
export function TaxRecordModal({
  record,
  open,
  onClose,
}: {
  record: BxWealthTaxRecord | null;
  open: boolean;
  onClose: () => void;
}) {
  if (!record) return null;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Tax record · ${record.tax_year}`}
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="bxw_modal_body">
        <MetricGrid
          ariaLabel="Tax record facts"
          items={[
            { label: "Tax year", value: record.tax_year },
            { label: "Fund", value: record.fund_code ?? "Not reported" },
            { label: "Form", value: record.form_type },
            {
              label: "Jurisdiction",
              value: humanizeLabel(record.jurisdiction ?? "Not reported"),
            },
            {
              label: "Document type",
              value: humanizeLabel(record.document_type),
            },
          ]}
        />
        <section aria-label="Key totals">
          <h3>Key totals</h3>
          {Object.keys(record.key_totals).length === 0 ? (
            <p className="bxw_muted">No key totals parsed for this record.</p>
          ) : (
            <dl className="bxw_key_totals">
              {Object.entries(record.key_totals).map(([label, value]) => (
                <div key={label}>
                  <dt>{humanizeLabel(label)}</dt>
                  <dd>{formatMoney(value)}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
        <p>
          <SourceLink
            documentId={record.source_document_id}
            page={record.source_page}
            label={`tax record ${record.tax_year}`}
          />
        </p>
      </div>
    </Modal>
  );
}

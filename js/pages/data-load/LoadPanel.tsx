import { useCallback } from "react";
import type {
  DomainEntry,
  DataLoadDraft,
  ParsedIdentifier,
  SourceCatalogEntry,
} from "../../types/dataLoad";
import { useDataLoadStore } from "../../store/dataLoadStore";
import { IdentifierBatchInput } from "./IdentifierBatchInput";
import { IdentifierSearch } from "./IdentifierSearch";
import { appendIdentifiersToDraft } from "./searchSelection";
import { LoadForm } from "./LoadForm";

/** Props for the draft-backed manual load panel. */
export interface LoadPanelProps {
  domains: DomainEntry[];
  sources: SourceCatalogEntry[];
  errors: Record<string, string[]>;
  running: boolean;
  catalogError: string | null;
  domainsLoading: boolean;
  catalogLoading: boolean;
  onSubmit: () => void;
  showIdentifierSearch?: boolean;
}

/**
 * Draft-backed load panel. Subscribing to the draft here keeps date and
 * identifier edits local: the page shell and the data tables do not re-render.
 */
export function LoadPanel({
  domains,
  sources,
  errors,
  running,
  catalogError,
  domainsLoading,
  catalogLoading,
  onSubmit,
  showIdentifierSearch = true,
}: LoadPanelProps) {
  const draft: DataLoadDraft = useDataLoadStore((state) => state.draft);
  const setDraft = useDataLoadStore((state) => state.setDraft);
  const handleIdentifierChange = useCallback(
    (text: string, identifiers: ParsedIdentifier[]) => {
      setDraft({ identifierText: text, identifiers });
    },
    [setDraft],
  );
  const handleAddIdentifiers = useCallback(
    (additions: ParsedIdentifier[]) => {
      const current = useDataLoadStore.getState().draft;
      const result = appendIdentifiersToDraft(current, additions);
      setDraft({
        identifierText: result.text,
        identifiers: result.identifiers,
      });
      return { added: result.added.length, skipped: result.skipped };
    },
    [setDraft],
  );
  const handleToggleCreateMissing = useCallback(
    (checked: boolean) => setDraft({ createMissingAssets: checked }),
    [setDraft],
  );

  return (
    <div className="obolargus_load_panel">
      {showIdentifierSearch ? (
        <IdentifierSearch
          draft={draft}
          sources={sources}
          onAddIdentifiers={handleAddIdentifiers}
          onToggleCreateMissing={handleToggleCreateMissing}
        />
      ) : null}
      <IdentifierBatchInput
        text={draft.identifierText}
        identifiers={draft.identifiers}
        errors={errors.identifiers}
        onChange={handleIdentifierChange}
      />
      <LoadForm
        draft={draft}
        domains={domains}
        sources={sources}
        errors={errors}
        running={running}
        catalogError={catalogError}
        domainsLoading={domainsLoading}
        catalogLoading={catalogLoading}
        onChange={setDraft}
        onSubmit={onSubmit}
      />
    </div>
  );
}

export default LoadPanel;

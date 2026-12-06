import { useState } from "react";
import { Button } from "lx_client/js/components/Button";
import { Input } from "lx_client/js/components/Input";
import {
  useScanWatchedFolderMutation,
  useUpdateImportSourceMutation,
} from "../../../query/importQueries";

/** Configure the optional watched-folder source. */
export function SourceLocationPanel() {
  const update = useUpdateImportSourceMutation();
  const scan = useScanWatchedFolderMutation();
  const [path, setPath] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="document-import__source">
      <Input
        id="document-import-source"
        label="Watched folder"
        value={path}
        onChange={setPath}
        placeholder="Leave empty to disable folder watching"
      />
      <Button
        variant="secondary"
        disabled={update.isPending}
        onClick={() => {
          void update.mutateAsync(path.trim() || null).then((result) => {
            setMessage(result.watched_folder ? `Watching ${result.watched_folder}` : "Watching disabled.");
          });
        }}
      >
        {update.isPending ? "Saving…" : "Save source"}
      </Button>
      <Button
        variant="secondary"
        disabled={scan.isPending}
        onClick={() => {
          void scan.mutateAsync().then((result) => {
            setMessage(`${result.sessions.length} session(s) discovered.`);
          });
        }}
      >
        {scan.isPending ? "Scanning…" : "Scan now"}
      </Button>
      {message ? <span className="document-import__muted">{message}</span> : null}
    </div>
  );
}

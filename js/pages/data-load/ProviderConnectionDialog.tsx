import React, { useCallback, useEffect, useState } from "react";
import { Badge } from "lx_client/js/components/Badge";
import { Button } from "lx_client/js/components/Button";
import { Input } from "lx_client/js/components/Input";
import { Modal } from "lx_client/js/components/Modal";
import {
  completeProviderConnection,
  disconnectProviderConnection,
  fetchProviderConnection,
  startProviderConnection,
} from "../../api/dataLoad";
import type {
  ConnectionStart,
  ProviderConnectionStatus,
  SourceConnectionStatus,
  SourceConnectionState,
} from "../../types/dataLoad";

export interface ProviderConnectionDialogProps {
  open: boolean;
  sourceName: string;
  connection?: SourceConnectionStatus | null;
  onClose: () => void;
  onConnectionChanged: () => void | Promise<void>;
}

function stateLabel(state: SourceConnectionState): string {
  switch (state) {
    case "connected":
      return "Connected";
    case "reconnect_required":
      return "Reconnect required";
    default:
      return "Not connected";
  }
}

function stateTone(state: SourceConnectionState): "success" | "warning" | "neutral" {
  if (state === "connected") return "success";
  if (state === "reconnect_required") return "warning";
  return "neutral";
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "The Charles Schwab connection request failed.";
}

/** Primary-owner-only Charles Schwab OAuth connection dialog. */
export function ProviderConnectionDialog({
  open,
  sourceName,
  connection,
  onClose,
  onConnectionChanged,
}: ProviderConnectionDialogProps) {
  const [status, setStatus] = useState<ProviderConnectionStatus | null>(null);
  const [start, setStart] = useState<ConnectionStart | null>(null);
  const [redirectUrl, setRedirectUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const refreshStatus = useCallback(async () => {
    try {
      const next = await fetchProviderConnection();
      setStatus(next);
    } catch {
      // Catalog metadata remains shown when the status endpoint is unavailable.
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setMessage(null);
    setStart(null);
    setRedirectUrl("");
    void refreshStatus();
  }, [open, refreshStatus]);

  const currentState: SourceConnectionState =
    status?.state ?? connection?.state ?? "not_connected";
  const currentMessage = status?.message ?? connection?.message ?? null;

  const onStart = useCallback(async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const next = await startProviderConnection();
      setStart(next);
      setMessage("Open the sign-in link, approve the app, then paste the final redirect URL.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }, []);

  const onComplete = useCallback(async () => {
    const trimmed = redirectUrl.trim();
    if (!trimmed) {
      setError("Paste the final redirect URL from the browser.");
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const next = await completeProviderConnection(trimmed);
      setStatus(next);
      setStart(null);
      setRedirectUrl("");
      setMessage("Charles Schwab is connected.");
      await onConnectionChanged();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }, [onConnectionChanged, redirectUrl]);

  const onDisconnect = useCallback(async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const next = await disconnectProviderConnection();
      setStatus(next);
      setStart(null);
      setMessage("Charles Schwab authorization cleared.");
      await onConnectionChanged();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }, [onConnectionChanged]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${sourceName} connection`}
      className="obolargus_provider_connection_modal"
      footer={
        <div className="obolargus_provider_connection_footer">
          {currentState !== "not_connected" ? (
            <Button
              type="button"
              variant="danger"
              onClick={() => void onDisconnect()}
              disabled={busy}
            >
              Disconnect
            </Button>
          ) : null}
          <Button type="button" onClick={onClose} disabled={busy}>
            Close
          </Button>
        </div>
      }
    >
      <div className="obolargus_provider_connection_status">
        <Badge tone={stateTone(currentState)}>{stateLabel(currentState)}</Badge>
        {currentMessage ? <p className="obolargus_form_note">{currentMessage}</p> : null}
        {status?.access_token_expires_at ? (
          <p className="obolargus_form_note">
            Access token expires {status.access_token_expires_at}
          </p>
        ) : null}
      </div>

      <p className="obolargus_form_note">
        Sign in to Charles Schwab in a browser. Obolargus never receives your
        password; copy the final address from the browser after approval and
        paste it below.
      </p>

      <div className="obolargus_provider_connection_actions">
        <Button type="button" onClick={() => void onStart()} disabled={busy}>
          {currentState === "connected" ? "Reconnect" : "Start sign-in"}
        </Button>
        {start ? (
          <a
            href={start.authorize_url}
            target="_blank"
            rel="noopener noreferrer"
            className="obolargus_provider_connection_link"
          >
            Open Charles Schwab sign-in
          </a>
        ) : null}
      </div>

      <Input
        id="schwab-redirect-url"
        label="Final redirect URL"
        type="url"
        value={redirectUrl}
        onChange={setRedirectUrl}
        placeholder="https://liorplayground.mooo.com/?code=...&session=..."
        disabled={busy}
        required
      />

      <div className="obolargus_provider_connection_actions">
        <Button
          type="button"
          variant="primary"
          onClick={() => void onComplete()}
          disabled={busy}
        >
          {busy ? "Working…" : "Complete connection"}
        </Button>
      </div>

      {error ? (
        <div className="obolargus_alert" role="alert">
          <p>{error}</p>
        </div>
      ) : null}
      {message ? (
        <p className="obolargus_form_note" role="status">
          {message}
        </p>
      ) : null}
    </Modal>
  );
}

export default ProviderConnectionDialog;

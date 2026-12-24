import React, { ComponentProps } from "react";
import { ProviderConnectionDialog } from "../ProviderConnectionDialog";

export default {
  title: "Data Load/ProviderConnectionDialog",
  component: ProviderConnectionDialog,
};

const args: ComponentProps<typeof ProviderConnectionDialog> = {
  open: false,
  sourceName: "Charles Schwab",
  connection: {
    state: "not_connected",
    access_token_expires_at: null,
    refresh_token_expires_at: null,
    message: "Authorization required",
  },
  onClose: () => undefined,
  onConnectionChanged: () => undefined,
};

export const NotConnected = { args: { ...args, open: true } };
export const ReconnectRequired = {
  args: {
    ...args,
    open: true,
    connection: {
      state: "reconnect_required",
      access_token_expires_at: null,
      refresh_token_expires_at: null,
      message: "Charles Schwab authorization expired; reconnect required.",
    },
  },
};
export const Connected = {
  args: {
    ...args,
    open: true,
    connection: {
      state: "connected",
      access_token_expires_at: "2026-12-23T12:30:00Z",
      refresh_token_expires_at: "2026-12-30T12:00:00Z",
      message: null,
    },
  },
};

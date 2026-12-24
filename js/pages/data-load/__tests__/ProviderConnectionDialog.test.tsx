import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ProviderConnectionDialog } from "../ProviderConnectionDialog";
import * as api from "../../../api/dataLoad";

jest.mock("../../../api/dataLoad", () => ({
  fetchProviderConnection: jest.fn(),
  startProviderConnection: jest.fn(),
  completeProviderConnection: jest.fn(),
  disconnectProviderConnection: jest.fn(),
}));

const mocked = api as jest.Mocked<typeof api>;

describe("ProviderConnectionDialog", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mocked.fetchProviderConnection.mockResolvedValue({
      provider: "charles_schwab",
      configured: true,
      credentials_present: true,
      state: "not_connected",
      access_token_expires_at: null,
      refresh_token_expires_at: null,
      message: "Authorization required",
    });
  });

  it("starts sign-in and completes with the pasted redirect URL", async () => {
    const user = userEvent.setup();
    const onChanged = jest.fn();
    mocked.startProviderConnection.mockResolvedValue({
      provider: "charles_schwab",
      authorize_url: "https://api.schwabapi.com/v1/oauth/authorize?client_id=x",
      state: "state-1",
      expires_at: "2026-12-23T12:00:00Z",
    });
    mocked.completeProviderConnection.mockResolvedValue({
      provider: "charles_schwab",
      configured: true,
      credentials_present: true,
      state: "connected",
      access_token_expires_at: "2026-12-23T12:30:00Z",
      refresh_token_expires_at: "2026-12-30T12:00:00Z",
      message: null,
    });
    render(
      <ProviderConnectionDialog
        open
        sourceName="Charles Schwab"
        connection={{
          state: "not_connected",
          access_token_expires_at: null,
          refresh_token_expires_at: null,
          message: "Authorization required",
        }}
        onClose={() => undefined}
        onConnectionChanged={onChanged}
      />,
    );
    await waitFor(() => expect(mocked.fetchProviderConnection).toHaveBeenCalled());
    await user.click(screen.getByRole("button", { name: "Start sign-in" }));
    expect(await screen.findByRole("link", { name: "Open Charles Schwab sign-in" })).toHaveAttribute(
      "href",
      "https://api.schwabapi.com/v1/oauth/authorize?client_id=x",
    );
    await user.type(
      screen.getByLabelText(/Final redirect URL/i),
      "https://liorplayground.mooo.com/?code=a&state=state-1",
    );
    await user.click(screen.getByRole("button", { name: "Complete connection" }));
    await waitFor(() =>
      expect(mocked.completeProviderConnection).toHaveBeenCalledWith(
        "https://liorplayground.mooo.com/?code=a&state=state-1",
      ),
    );
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(screen.getByText("Connected")).toBeInTheDocument();
  });

  it("shows a safe error when the redirect URL is rejected", async () => {
    const user = userEvent.setup();
    mocked.completeProviderConnection.mockRejectedValue(
      new Error("authorization state is invalid or expired"),
    );
    render(
      <ProviderConnectionDialog
        open
        sourceName="Charles Schwab"
        connection={{
          state: "reconnect_required",
          access_token_expires_at: null,
          refresh_token_expires_at: null,
          message: "Reconnect required",
        }}
        onClose={() => undefined}
        onConnectionChanged={() => undefined}
      />,
    );
    await user.type(screen.getByLabelText(/Final redirect URL/i), "https://bad.example/?code=x");
    await user.click(screen.getByRole("button", { name: "Complete connection" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "authorization state is invalid or expired",
    );
  });

  it("disconnects a connected source", async () => {
    const user = userEvent.setup();
    mocked.fetchProviderConnection.mockResolvedValue({
      provider: "charles_schwab",
      configured: true,
      credentials_present: true,
      state: "connected",
      access_token_expires_at: null,
      refresh_token_expires_at: null,
      message: null,
    });
    mocked.disconnectProviderConnection.mockResolvedValue({
      provider: "charles_schwab",
      configured: true,
      credentials_present: true,
      state: "not_connected",
      access_token_expires_at: null,
      refresh_token_expires_at: null,
      message: "Authorization required",
    });
    render(
      <ProviderConnectionDialog
        open
        sourceName="Charles Schwab"
        connection={{
          state: "connected",
          access_token_expires_at: null,
          refresh_token_expires_at: null,
          message: null,
        }}
        onClose={() => undefined}
        onConnectionChanged={() => undefined}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Disconnect" }));
    await waitFor(() => expect(mocked.disconnectProviderConnection).toHaveBeenCalled());
    expect(await screen.findByText("Not connected")).toBeInTheDocument();
  });
});

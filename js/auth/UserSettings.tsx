import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "lx_client/js/components/Button";
import { clearOfflineCachesForIdentityChange } from "../offline/identityBoundary";
import { AUTH_ENABLED } from "./config";
import { useAuthStore } from "./store";

/** Signed-in owner account controls rendered inside application settings. */
export function UserSettings() {
  const queryClient = useQueryClient();
  const actor = useAuthStore((state) => state.actor);
  const clearSession = useAuthStore((state) => state.clearSession);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!AUTH_ENABLED || !actor) return null;

  const signOut = async () => {
    setSigningOut(true);
    setError(null);
    try {
      const result = await clearOfflineCachesForIdentityChange("sign-out");
      if (result.failedCaches.length > 0) {
        setError(
          "Offline data from this account could not be cleared. Sign-out is blocked; retry.",
        );
        return;
      }
      queryClient.clear();
      clearSession();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <section className="obolargus_user_settings" aria-label="Account">
      <h3 className="obolargus_user_settings_title">Account</h3>
      <p className="obolargus_user_settings_identity">{actor.email}</p>
      {error ? (
        <p className="obolargus_user_settings_error" role="alert">
          {error}
        </p>
      ) : null}
      <Button
        variant="secondary"
        block
        disabled={signingOut}
        onClick={() => void signOut()}
      >
        {signingOut ? "Signing out…" : "Sign out"}
      </Button>
    </section>
  );
}

export default UserSettings;

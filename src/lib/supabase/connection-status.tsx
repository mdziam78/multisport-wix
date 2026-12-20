import "server-only";

import { createClient } from "./server";

export async function SupabaseConnectionStatus() {
  if (process.env.NODE_ENV !== "development") return null;

  let connected = false;
  try {
    const supabase = await createClient();
    // This reserved relation intentionally does not exist. PGRST205 confirms
    // that the key reached PostgREST's schema cache; a generic 404 does not.
    // No diagnostic schema or customer records are needed. This is a Data API
    // connectivity probe, not proof of permissions on future product tables.
    const { error } = await supabase
      .from("__ms_connection_probe__")
      .select("*")
      .limit(0)
      .abortSignal(AbortSignal.timeout(5000));
    connected = error?.code === "PGRST205";
  } catch {
    // Do not expose configuration, keys or infrastructure errors in HTML/logs.
  }

  return (
    <p role="status" className="text-sm">
      Supabase: {connected ? "połączenie potwierdzone" : "połączenie niedostępne"}.
    </p>
  );
}

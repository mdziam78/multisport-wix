import "server-only";
import { getIdentity } from "./identity";

// Only call with claims returned by auth.getClaims(), never decoded client input.
// Supabase documents recovery and email/signup as distinct signed AMR methods.
export function hasRecentAuthMethod(claims: { amr?: unknown }, method: "recovery" | "email/signup") {
  if (!Array.isArray(claims.amr)) return false;
  const now = Date.now() / 1000;
  return claims.amr.some((entry: unknown) =>
    typeof entry === "object" && entry !== null &&
    "method" in entry && entry.method === method &&
    "timestamp" in entry && typeof entry.timestamp === "number" &&
    Number.isInteger(entry.timestamp) && entry.timestamp <= now &&
    now - entry.timestamp <= 600,
  );
}

export async function getRecoveryIdentity(readOnly = true) {
  const identity = await getIdentity(readOnly);
  if (!identity || !hasRecentAuthMethod(identity.claims, "recovery")) return null;
  return identity;
}

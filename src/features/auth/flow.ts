import "server-only";
import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { getIdentity } from "./identity";

type AuthFlow = {
  kind: "signup" | "recovery" | "password";
  createdAt: number;
  verifierDigest?: string;
  userId?: string;
  sessionId?: string;
};

export async function getFlow() {
  const password = process.env.AUTH_FLOW_SECRET;
  if (!password || password.length < 32) throw new Error("Brak konfiguracji bezpiecznego przepływu Auth.");
  return getIronSession<AuthFlow>(await cookies(), {
    password,
    cookieName: "ms-auth-flow",
    ttl: 3600,
    cookieOptions: { httpOnly: true, secure: process.env.APP_ENV === "preview", sameSite: "lax", path: "/" },
  });
}

export async function verifierDigest() {
  const project = new URL(getSupabaseConfig().url).hostname.split(".")[0];
  const name = `sb-${project}-auth-token-code-verifier`;
  const values = (await cookies()).getAll()
    .filter((cookie) => cookie.name === name || cookie.name.startsWith(`${name}.`))
    .sort((a, b) => a.name.localeCompare(b.name));
  if (!values.length) return null;
  // Bind the sealed flow kind to the precise verifier produced by the SDK.
  // A client-controlled SDK redirectType alone is never authorization.
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(values)));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function beginFlow(kind: "signup" | "recovery") {
  const flow = await getFlow();
  const digest = await verifierDigest();
  if (!digest) throw new Error("Nie udało się rozpocząć bezpiecznego przepływu Auth.");
  flow.kind = kind;
  flow.createdAt = Date.now();
  flow.verifierDigest = digest;
  delete flow.userId;
  delete flow.sessionId;
  await flow.save();
}

export async function getRecoveryIdentity(readOnly = true) {
  const flow = await getFlow();
  if (flow.kind !== "password" || !flow.createdAt || Date.now() - flow.createdAt > 600_000 || flow.createdAt > Date.now()) return null;
  const identity = await getIdentity(readOnly);
  if (!identity || flow.userId !== identity.user.id || flow.sessionId !== identity.claims.session_id) return null;
  return { ...identity, flow };
}

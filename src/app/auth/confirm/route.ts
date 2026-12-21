import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getFlow, verifierDigest } from "@/features/auth/flow";
import { getIdentity } from "@/features/auth/identity";
import { localOrigin, previewOrigin } from "@/features/auth/origin";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const origin = process.env.APP_ENV === "preview" ? previewOrigin : localOrigin;
  const go = (path: "/app" | "/ustaw-haslo" | "/auth/blad") => {
    const response = NextResponse.redirect(new URL(path, origin), 303);
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    response.headers.set("Referrer-Policy", "strict-origin");
    return response;
  };
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  // No returnTo/next/type/token_hash inputs. Both outcomes are fixed in code.
  if (!code || code.length > 2048 || params.getAll("code").length !== 1 || Array.from(params.keys()).some((key) => key !== "code")) return go("/auth/blad");
  const flow = await getFlow();
  if ((flow.kind !== "signup" && flow.kind !== "recovery") || !flow.createdAt || flow.createdAt > Date.now() || Date.now() - flow.createdAt > 3600_000 || !flow.verifierDigest || flow.verifierDigest !== await verifierDigest()) return go("/auth/blad");
  const kind = flow.kind;
  const supabase = await createClient({ useSession: true });
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  flow.destroy();
  if (error || !data.session) return go("/auth/blad");
  const identity = await getIdentity(false);
  if (!identity || identity.user.id !== data.user.id) {
    await supabase.auth.signOut({ scope: "local" });
    return go("/auth/blad");
  }
  if (kind === "recovery") {
    const grant = await getFlow();
    grant.kind = "password";
    grant.createdAt = Date.now();
    grant.userId = identity.user.id;
    grant.sessionId = identity.claims.session_id;
    await grant.save();
    return go("/ustaw-haslo");
  }
  return go("/app");
}

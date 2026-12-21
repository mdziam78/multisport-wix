import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { hasRecentAuthMethod } from "@/features/auth/flow";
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
  const supabase = await createClient({ useSession: true });
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.session) return go("/auth/blad");
  const identity = await getIdentity(false);
  if (!identity || identity.user.id !== data.user.id) {
    await supabase.auth.signOut({ scope: "local" });
    return go("/auth/blad");
  }
  if (hasRecentAuthMethod(identity.claims, "recovery")) return go("/ustaw-haslo");
  if (hasRecentAuthMethod(identity.claims, "email/signup")) return go("/app");
  // Unsupported signed method: never fall back to SDK cookie/query type.
  await supabase.auth.signOut({ scope: "local" });
  return go("/auth/blad");
}

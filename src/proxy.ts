import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

// Landing is intentionally excluded: no cookies, refresh or layout changes there.
export const config = {
  matcher: ["/app/:path*", "/logowanie", "/rejestracja", "/odzyskaj-haslo", "/ustaw-haslo", "/auth/:path*"],
};

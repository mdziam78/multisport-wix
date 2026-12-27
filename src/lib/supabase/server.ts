import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseConfig } from "./config";

export async function createClient<Database = unknown>({ readOnly = false, useSession = false, mediaCapability }: { readOnly?: boolean; useSession?: boolean; mediaCapability?: string } = {}) {
  const { url, publishableKey } = getSupabaseConfig();
  const cookieStore = await cookies();

  // Request-scoped client: never share cookies between requests.
  return createServerClient<Database>(url, publishableKey, {
    cookieOptions: { secure: process.env.APP_ENV === "preview", sameSite: "lax", httpOnly: true },
    global: {
      ...(mediaCapability ? { headers: { 'x-media-capability': mediaCapability } } : {}),
      fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
    },
    cookies: {
      // Existing public infrastructure probes never need a user's session.
      // Auth explicitly opts in; this also keeps diagnostics outside Proxy
      // from refreshing/writing cookies during a public Server Component render.
      getAll: () => useSession ? cookieStore.getAll() : [],
      setAll(cookiesToSet) {
        // Only Server Components opt into readOnly. Proxy refreshes before render.
        // Actions/Route Handlers must surface write failures, never hide them.
        if (useSession && !readOnly) cookiesToSet.forEach(({ name, value, options }) =>
          cookieStore.set(name, value, options));
      },
    },
  });
}

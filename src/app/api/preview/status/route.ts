import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// Infrastructure endpoint behind Cloudflare Access; never returns configuration.
export async function GET() {
  if (process.env.APP_ENV !== "preview") return new Response(null, { status: 404 });

  let available = false;
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("__ms_connection_probe__")
      .select("*").limit(0).abortSignal(AbortSignal.timeout(5000));
    available = error?.code === "PGRST205";
  } catch {
    // No infrastructure errors or credentials in logs or responses.
  }

  const commit = process.env.APP_GIT_SHA;
  const validCommit = typeof commit === "string" && /^[a-f0-9]{40}$/.test(commit);
  return Response.json({
    environment: "preview",
    commit: validCommit ? commit : null,
    supabaseDataApi: available ? "available" : "unavailable",
  }, {
    status: available && validCommit ? 200 : 503,
    headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet" },
  });
}

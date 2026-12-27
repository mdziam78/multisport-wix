import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";

const origin = "https://multisport-wix-preview.mdziam.workers.dev";
const id = process.env.PREVIEW_ACCESS_CLIENT_ID;
const secret = process.env.PREVIEW_ACCESS_CLIENT_SECRET;
assert.ok(id && secret, "Brak tokenu testowego Cloudflare Access.");
const headers = {
  "CF-Access-Client-Id": id,
  "CF-Access-Client-Secret": secret,
};
const request = (path, authenticated = true) =>
  fetch(new URL(path, origin), {
    redirect: "manual",
    signal: AbortSignal.timeout(15000),
    headers: authenticated ? headers : {},
  });
async function verifyDeployment() {
  const anonymous = await request("/", false);
  assert.ok(
    [302, 401, 403].includes(anonymous.status),
    "PREVIEW nie blokuje dostępu anonimowego.",
  );
  for (const path of [
    "/",
    "/design-system",
    "/robots.txt",
    "/api/preview/status",
    "/logowanie",
    "/rejestracja",
    "/odzyskaj-haslo",
    "/ustaw-haslo",
    "/auth/blad",
  ]) {
    const response = await request(path);
    assert.equal(response.status, 200, "Niedostępna trasa PREVIEW.");
    assert.match(response.headers.get("x-robots-tag") ?? "", /noindex/);
    const body = await response.text();
    assert.ok(
      !body.includes("sb_publishable_") && !body.includes("supabase.co"),
    );
    if (path === "/") {
      assert.match(body, /Multisport/);
      assert.match(body, /href="\/design-system"/);
      assert.ok(!body.includes("Supabase:"));
    } else if (path === "/design-system") {
      assert.match(response.headers.get("content-type") ?? "", /text\/html/);
      assert.ok(body.includes("ENERGY"), "Brak katalogu ENERGY.");
      const heading = (body.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "")
        .replace(/<[^>]*>/g, "")
        .replace(/\s+/g, " ")
        .trim();
      assert.equal(heading, "Mniej tarcia.Więcej energii.", "Niepoprawny nagłówek katalogu ENERGY.");
    } else if (path === "/robots.txt") {
      assert.match(body, /Disallow: \//);
    } else if (path === "/api/preview/status") {
      const status = JSON.parse(body);
      assert.equal(status.environment, "preview");
      assert.equal(status.supabaseDataApi, "available");
      assert.equal(status.commit, process.env.GITHUB_SHA);
    } else {
      assert.match(response.headers.get("cache-control") ?? "", /no-store/);
      assert.match(response.headers.get("content-type") ?? "", /text\/html/);
      if (path === "/ustaw-haslo") assert.ok(!body.includes('name="password"'), "Formularz resetu bez zweryfikowanego przeplywu.");
    }
  }
  for (const path of ["/app", "/app/kontakty", "/app/miniatura", "/app/edytuj", "/app/podglad?source=draft"]) {
    const app = await request(path);
    assert.ok([303, 307].includes(app.status), "Anonimowa trasa pulpitu nie zostala odrzucona.");
    assert.ok(new URL(app.headers.get("location"), origin).pathname === "/logowanie");
    assert.match(app.headers.get("cache-control") ?? "", /no-store/);
  }
  for(const path of ['/app/api/media','/app/api/media/00000000-0000-0000-0000-000000000000']){
    const response=await request(path);assert.equal(response.status,401);assert.match(response.headers.get('cache-control')??'',/no-store/);
  }
  const badCallback = await request("/auth/confirm?code=invalid&next=https://example.invalid");
  assert.equal(badCallback.status, 303);
  assert.equal(new URL(badCallback.headers.get("location"), origin).pathname, "/auth/blad");
  const anonymousAuth = await request("/logowanie", false);
  assert.ok([302, 401, 403].includes(anonymousAuth.status), "Auth dostepne bez Cloudflare Access.");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  assert.ok(url && key, "Brak publicznej konfiguracji modelu stron.");
  const publicClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
  const projection = await publicClient.rpc("site_current_publication", { p_site_id: "00000000-0000-0000-0000-000000000000" });
  assert.ok(!projection.error && projection.data === null, "Publiczne RPC modelu stron niedostepne lub zwraca nieoczekiwane dane.");
  const mediaDenied=await publicClient.rpc('media_list');assert.equal(mediaDenied.error?.code,'42501','Anonymous media registry access must be denied');
  const builderDenied=await publicClient.rpc('builder_save',{p_expected_revision:0,p_payload:{}});assert.equal(builderDenied.error?.code,'42501','Anonymous builder creation must be denied');
}

// Cloudflare can briefly serve the previous version while a deployment propagates.
// Every attempt must pass all checks, including the exact expected Git commit.
let lastError;
for (let attempt = 0; attempt < 10; attempt++) {
  try {
    await verifyDeployment();
    console.log(
      "PREVIEW: ochrona, katalog ENERGY, HTTP, noindex, Supabase Data API, RPC stron i commit — OK.",
    );
    process.exit(0);
  } catch (error) {
    lastError = error;
    if (attempt < 9) await new Promise((resolve) => setTimeout(resolve, 3000));
  }
}
throw lastError;

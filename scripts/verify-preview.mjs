import assert from "node:assert/strict";

const origin = "https://multisport-wix-preview.mdziam.workers.dev";
const id = process.env.PREVIEW_ACCESS_CLIENT_ID;
const secret = process.env.PREVIEW_ACCESS_CLIENT_SECRET;
assert.ok(id && secret, "Brak tokenu testowego Cloudflare Access.");
const headers = { "CF-Access-Client-Id": id, "CF-Access-Client-Secret": secret };
const request = (path, authenticated = true) => fetch(new URL(path, origin), {
  redirect: "manual", signal: AbortSignal.timeout(15000),
  headers: authenticated ? headers : {},
});
const anonymous = await request("/", false);
assert.ok([302, 401, 403].includes(anonymous.status), "PREVIEW nie blokuje dostępu anonimowego.");
for (const path of ["/", "/robots.txt", "/api/preview/status"]) {
  const response = await request(path);
  assert.equal(response.status, 200, "Niedostępna trasa PREVIEW.");
  assert.match(response.headers.get("x-robots-tag") ?? "", /noindex/);
  const body = await response.text();
  assert.ok(!body.includes("sb_publishable_") && !body.includes("supabase.co"));
  if (path === "/") {
    assert.match(body, /Multisport/);
    assert.ok(!body.includes("Supabase:"));
  } else if (path === "/robots.txt") {
    assert.match(body, /Disallow: \//);
  } else {
    const status = JSON.parse(body);
    assert.equal(status.environment, "preview");
    assert.equal(status.supabaseDataApi, "available");
    assert.equal(status.commit, process.env.GITHUB_SHA);
  }
}
console.log("PREVIEW: ochrona, HTTP, noindex, Supabase Data API i commit — OK.");

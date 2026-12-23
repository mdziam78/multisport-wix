import { test, expect, type Page, type BrowserContext } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { loadEnvConfig } from "@next/env";
import { createServerClient } from "@supabase/ssr";
import { setTimeout as delay } from "node:timers/promises";

loadEnvConfig(process.cwd());

async function field(page: Page, name: string, value: string) {
  // Avoid credentials in locator.fill call logs, screenshots or traces.
  await page.evaluate(({ name, value }) => {
    const input = document.querySelector<HTMLInputElement>(`input[name="${name}"]`);
    if (!input) throw new Error("Brak wymaganego pola formularza.");
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, { name, value });
}

async function access(context: BrowserContext, origin: string) {
  if (!origin.startsWith("https://")) return;
  if (process.env.AUTH_TEST_MANUAL_ACCESS === "1") {
    const gate = await context.newPage();
    await gate.goto(`${origin}/logowanie`);
    stage("waiting-owner-access-login");
    await expect.poll(() => new URL(gate.url()).origin, { timeout: 600_000 }).toBe(origin);
    await expect(gate.getByRole("heading", { level: 1 })).toHaveText("Dobrze Cię widzieć", { timeout: 30_000 });
    await gate.close();
    return;
  }
  throw new Error("Test PREVIEW wymaga normalnego zalogowania właściciela do Access w widocznej przeglądarce. Nie kopiuj sekretów ani cookies.");
}

function stage(value: string) {
  mkdirSync(".cloudflare", { recursive: true });
  writeFileSync(".cloudflare/auth-test-stage.json", JSON.stringify({ stage: value, at: new Date().toISOString() }));
  console.log(`AUTH_TEST_STAGE:${value}`);
}

async function emailLink(page: Page, kind: "signup" | "recovery" | "used-recovery", destination: string) {
  await page.bringToFront();
  stage(`waiting-${kind}-email`);
  // The owner opens the actual email link in this test window. Its token is
  // never copied into chat, files, trace, test output, or another context.
  await expect.poll(() => new URL(page.url()).pathname, { timeout: 600_000 }).toBe(destination);
}

test("Auth LIVE: rejestracja, potwierdzenie, sesje, wylogowanie i reset", async ({ browser, baseURL }) => {
  const email = process.env.AUTH_TEST_EMAIL;
  const password = process.env.AUTH_TEST_PASSWORD;
  const nextPassword = process.env.AUTH_TEST_NEW_PASSWORD;
  if (!email || !password || !nextPassword || !baseURL) throw new Error("Brak jawnie skonfigurowanego konta do rzeczywistego testu Auth.");
  const first = await browser.newContext({ baseURL });
  const second = await browser.newContext({ baseURL });
  await access(first, baseURL);
  await access(second, baseURL);
  const a = await first.newPage();
  const b = await second.newPage();
  const at = async (page: Page, path: string) => expect.poll(() => new URL(page.url()).pathname).toBe(path);
  const login = async (page: Page, credential: string) => {
    await page.goto("/logowanie");
    await field(page, "email", email);
    await field(page, "password", credential);
    await page.getByRole("button", { name: "Zaloguj się", exact: true }).click();
  };
  try {
    await b.goto("/app"); await at(b, "/logowanie");
    await a.goto("/rejestracja");
    await field(a, "email", email); await field(a, "password", password); await field(a, "confirmation", password);
    await a.getByRole("button", { name: "Załóż konto", exact: true }).click();
    await expect(a.locator("main [data-slot=alert]")).toHaveAttribute("role", "status");
    await a.goto("/app"); await at(a, "/logowanie");
    await login(b, password);
    await expect(b.locator("main [data-slot=alert]")).toContainText("Nie udało się zalogować.");
    await emailLink(a, "signup", "/app");
    const response = await a.reload();
    expect(response?.headers()["cache-control"]).toContain("no-store");
    expect((await a.locator("header").textContent())?.includes(email)).toBe(true);
    await a.goto("/logowanie"); await at(a, "/app");
    await a.goto("/rejestracja"); await at(a, "/app");
    await b.goto("/app"); await at(b, "/logowanie");
    await login(b, password); await at(b, "/app");
    await b.goto("/ustaw-haslo?type=recovery"); await expect(b.locator("form")).toHaveCount(0);
    await a.getByRole("button", { name: "Wyloguj się" }).click(); await at(a, "/logowanie");
    await a.goto("/app"); await at(a, "/logowanie");
    await b.goto("/app"); await at(b, "/app");
    await b.getByRole("button", { name: "Wyloguj się" }).click(); await at(b, "/logowanie");
    stage("session-isolation-and-logout-passed");
    await a.goto("/odzyskaj-haslo"); await field(a, "email", email);
    await a.getByRole("button", { name: "Wyślij link do resetu" }).click();
    await expect(a.locator("main [data-slot=alert]")).toHaveAttribute("role", "status");
    await emailLink(a, "recovery", "/ustaw-haslo");
    await field(a, "password", nextPassword); await field(a, "confirmation", nextPassword);
    await a.getByRole("button", { name: "Zapisz nowe hasło" }).click(); await at(a, "/logowanie");
    await emailLink(a, "used-recovery", "/auth/blad");
    await a.goto("/ustaw-haslo"); await expect(a.locator("form")).toHaveCount(0);
    await login(a, password); await expect(a.locator("main [data-slot=alert]")).toContainText("Nie udało się zalogować.");
    await login(a, nextPassword); await at(a, "/app");
    // Measure expiry from the actual service-issued, verified token. Never
    // edit exp/expires_at, shorten server policy, or insert a fabricated token.
    const snapshot = await first.cookies(baseURL);
    const verifier = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
      cookies: {
        getAll: () => snapshot.map(({ name, value }) => ({ name, value })),
        setAll: () => { throw new Error("Test czasu nie może odświeżać tokenu zamiast aplikacji."); },
      },
    });
    const verified = await verifier.auth.getClaims();
    if (verified.error || !verified.data?.claims.exp) throw new Error("Nie zweryfikowano czasu rzeczywistej sesji.");
    const deadline = verified.data.claims.exp * 1000 + 2000;
    if (deadline - Date.now() > 4_200_000) throw new Error("Ważność sesji przekracza 70 minut. Test wymaga dłuższego rzeczywistego oczekiwania, bez modyfikacji tokenu.");
    const authCookies = (values: typeof snapshot) => values.filter(({ name }) => name.startsWith("sb-") && name.includes("auth-token")).map(({ name, value }) => `${name}=${value}`).sort().join(";");
    const beforeRefresh = authCookies(snapshot);
    stage("waiting-natural-token-expiry");
    while (Date.now() < deadline) await delay(Math.min(60_000, deadline - Date.now()));
    const refreshed = await a.reload(); await at(a, "/app");
    expect(refreshed?.headers()["cache-control"]).toContain("no-store");
    expect(authCookies(await first.cookies(baseURL)) !== beforeRefresh).toBe(true);
    await a.reload(); await at(a, "/app");
    stage("natural-token-expiry-and-refresh-passed");
    // Lose the application session while retaining the owner's independent
    // Cloudflare Access session required to reach the application at all.
    await first.clearCookies({ name: /^sb-/ }); await a.reload(); await at(a, "/logowanie");
    stage("passed");
  } finally { await first.close(); await second.close(); }
});

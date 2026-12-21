import { test, expect, type Page, type BrowserContext } from "@playwright/test";
import { mkdirSync, writeFileSync, readFileSync, existsSync, unlinkSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { loadEnvConfig } from "@next/env";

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

async function access(context: BrowserContext, origin: string, authenticatedAccessContext?: BrowserContext) {
  if (!origin.startsWith("https://")) return;
  const id = process.env.PREVIEW_ACCESS_CLIENT_ID;
  const secret = process.env.PREVIEW_ACCESS_CLIENT_SECRET;
  if ((!id || !secret) && process.env.AUTH_TEST_MANUAL_ACCESS === "1") {
    if (authenticatedAccessContext) {
      // Share only the owner's Access gate approval, never application cookies.
      const approval = (await authenticatedAccessContext.cookies(origin)).filter((cookie) => cookie.name === "CF_Authorization");
      if (!approval.length) throw new Error("Brak zatwierdzonej sesji Cloudflare Access.");
      await context.addCookies(approval);
      return;
    }
    const gate = await context.newPage();
    await gate.goto(`${origin}/logowanie`);
    stage("waiting-owner-access-login");
    await expect.poll(() => new URL(gate.url()).origin, { timeout: 600_000 }).toBe(origin);
    await expect(gate.getByRole("heading", { level: 1 })).toHaveText("Dobrze Cię widzieć", { timeout: 30_000 });
    await gate.close();
    return;
  }
  if (!id || !secret) throw new Error("Brak dostępu Access. Użyj kontrolowanych poświadczeń lub jawnego trybu ręcznego w widocznej przeglądarce.");
  await context.route(`${origin}/**`, async (route) => route.continue({ headers: { ...route.request().headers(), "CF-Access-Client-Id": id, "CF-Access-Client-Secret": secret } }));
}

function stage(value: string) {
  mkdirSync(".cloudflare", { recursive: true });
  writeFileSync(".cloudflare/auth-test-stage.json", JSON.stringify({ stage: value, at: new Date().toISOString() }));
  console.log(`AUTH_TEST_STAGE:${value}`);
}

async function emailLink(kind: "signup" | "recovery") {
  const path = `.cloudflare/auth-${kind}-link.txt`;
  stage(`waiting-${kind}-email`);
  for (let attempt = 0; attempt < 600; attempt++) {
    if (existsSync(path)) {
      const link = readFileSync(path, "utf8").trim().replaceAll("&amp;", "&");
      unlinkSync(path);
      let url: URL;
      try { url = new URL(link); } catch { throw new Error("Nieprawidłowy link testowy."); }
      const service = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!);
      const origin = process.env.AUTH_TEST_BASE_URL ?? "http://localhost:3000";
      expect(url.protocol === "https:" && url.host === service.host && url.pathname === "/auth/v1/verify" && url.searchParams.get("type") === kind && url.searchParams.get("redirect_to") === `${origin}/auth/confirm`).toBe(true);
      return link;
    }
    await delay(1000);
  }
  throw new Error("Nie otrzymano rzeczywistej wiadomości Auth w czasie testu. Nie zastępuj linku tokenem administracyjnym.");
}

test("Auth LIVE: rejestracja, potwierdzenie, sesje, wylogowanie i reset", async ({ browser, baseURL }) => {
  const email = process.env.AUTH_TEST_EMAIL;
  const password = process.env.AUTH_TEST_PASSWORD;
  const nextPassword = process.env.AUTH_TEST_NEW_PASSWORD;
  if (!email || !password || !nextPassword || !baseURL) throw new Error("Brak jawnie skonfigurowanego konta do rzeczywistego testu Auth.");
  for (const kind of ["signup", "recovery"]) {
    const path = `.cloudflare/auth-${kind}-link.txt`;
    if (existsSync(path)) unlinkSync(path);
  }
  const first = await browser.newContext({ baseURL });
  const second = await browser.newContext({ baseURL });
  await access(first, baseURL);
  await access(second, baseURL, first);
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
    const signup = await emailLink("signup");
    await a.goto(signup); await at(a, "/app");
    const response = await a.reload();
    expect(response?.headers()["cache-control"]).toContain("no-store");
    expect((await a.locator("main").textContent())?.includes(email)).toBe(true);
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
    const recovery = await emailLink("recovery");
    await a.goto(recovery); await at(a, "/ustaw-haslo");
    await field(a, "password", nextPassword); await field(a, "confirmation", nextPassword);
    await a.getByRole("button", { name: "Zapisz nowe hasło" }).click(); await at(a, "/logowanie");
    await a.goto(recovery); await at(a, "/auth/blad");
    await a.goto("/ustaw-haslo"); await expect(a.locator("form")).toHaveCount(0);
    await login(a, password); await expect(a.locator("main [data-slot=alert]")).toContainText("Nie udało się zalogować.");
    await login(a, nextPassword); await at(a, "/app");
    await first.clearCookies(); await a.reload(); await at(a, "/logowanie");
    stage("passed");
  } finally { await first.close(); await second.close(); }
});

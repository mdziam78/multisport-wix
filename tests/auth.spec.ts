import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

for (const width of [360, 768, 1440]) {
  test(`Auth: logowanie ${width}px, axe i klawiatura`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    const response = await page.goto("/logowanie");
    expect(response?.headers()["cache-control"]).toContain("no-store");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dobrze Cię widzieć");
    await page.getByLabel("Hasło", { exact: true }).fill("synthetic-password");
    await page.getByRole("button", { name: "Pokaż hasło", exact: true }).click();
    await expect(page.getByLabel("Hasło", { exact: true })).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Ukryj hasło", exact: true }).click();
    await expect(page.getByLabel("Hasło", { exact: true })).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Zaloguj się", exact: true }).click();
    await expect(page.getByLabel("E-mail")).toBeFocused();
    await expect(page.getByText("Wpisz poprawny adres e-mail.")).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Hasło", { exact: true })).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(axe.violations).toEqual([]);
    await page.screenshot({ path: `test-results/auth-login-${width}.png`, fullPage: true });
  });
}

test("Auth: anonimowy /app i dwa oddzielne konteksty", async ({ browser }) => {
  const first = await browser.newContext();
  const second = await browser.newContext();
  for (const context of [first, second]) {
    const page = await context.newPage();
    await page.goto("http://localhost:3000/app");
    await expect(page).toHaveURL(/\/logowanie$/);
    await expect(page.getByRole("heading", { name: "Moja strona", exact: true })).toHaveCount(0);
  }
  await first.close();
  await second.close();
});

test("Auth: serwer odrzuca błędne dane bez JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/logowanie");
  await page.getByRole("button", { name: "Zaloguj się", exact: true }).click();
  await expect(page.getByText("Wpisz poprawny adres e-mail.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Moja strona", exact: true })).toHaveCount(0);
  await context.close();
});

test("Auth: nieprawidłowe cookie nie daje dostępu do konta", async ({ context, page }) => {
  const project = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname.split(".")[0];
  await context.addCookies([{ name: `sb-${project}-auth-token`, value: "invalid-session", domain: "localhost", path: "/" }]);
  await page.goto("/app");
  await expect(page).toHaveURL(/\/logowanie$/);
  await expect(page.getByRole("heading", { name: "Moja strona", exact: true })).toHaveCount(0);
});

for (const width of [360, 768, 1440]) {
  for (const path of ["/rejestracja", "/odzyskaj-haslo", "/ustaw-haslo", "/auth/blad"]) {
    test(`Auth: ${path} ${width}px, axe i brak overflow`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      expect(response?.headers()["cache-control"]).toContain("no-store");
      expect(response?.headers()["x-robots-tag"]).toContain("noindex");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
      if (path === "/ustaw-haslo") await expect(page.locator("form")).toHaveCount(0);
    });
  }
}

test("Auth: zamknięty callback i brak autoryzacji przez query/cookie", async ({ context, page }) => {
  await context.addCookies([{ name: "ms-auth-flow", value: "recovery", domain: "localhost", path: "/" }]);
  for (const path of ["/auth/confirm", "/auth/confirm?code=invalid", "/auth/confirm?code=invalid&next=https://example.invalid", "/auth/confirm?token_hash=invalid&type=recovery"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/auth\/blad$/);
  }
  await page.goto("/ustaw-haslo?type=recovery&authorized=true");
  await expect(page.locator("form")).toHaveCount(0);
});

test("Auth: rejestracja waliduje hasło i potwierdzenie", async ({ page }) => {
  await page.goto("/rejestracja");
  await page.getByLabel("E-mail").fill("synthetic@example.invalid");
  await page.getByLabel("Hasło", { exact: true }).fill("short");
  await page.getByLabel("Powtórz hasło").fill("different");
  await page.getByRole("button", { name: "Załóż konto", exact: true }).click();
  await expect(page.getByText("Hasło musi mieć od 12 do 128 znaków.")).toBeVisible();
  await expect(page.getByText("Hasła muszą być takie same.")).toBeVisible();
});

test("Auth: żądanie akcji z obcego Origin jest odrzucone", async ({ browser, request }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("http://localhost:3000/logowanie");
  const fields = await page.locator("form input[type=hidden]").evaluateAll((nodes) => Object.fromEntries(nodes.map((node) => [(node as HTMLInputElement).name, (node as HTMLInputElement).value])));
  const response = await request.post("http://localhost:3000/logowanie", { headers: { origin: "https://example.invalid" }, multipart: fields });
  expect(response.status()).toBe(500);
  expect(response.headers()["set-cookie"] ?? "").not.toContain("auth-token");
  await context.close();
});

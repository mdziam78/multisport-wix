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
    await expect(page.getByRole("heading", { name: "Moje konto" })).toHaveCount(0);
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
  await expect(page.getByRole("heading", { name: "Moje konto" })).toHaveCount(0);
  await context.close();
});

test("Auth: rzeczywisty Supabase odrzuca niepoprawne logowanie", async ({ page, request }) => {
  const response = await request.post(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY! },
    data: { email: "ms-auth-nonexistent@example.invalid", password: "synthetic-invalid-password" },
  });
  expect(response.status()).toBe(400);
  expect((await response.json()).error_code).toBe("invalid_credentials");
  await page.goto("/logowanie?next=https://example.invalid");
  await page.getByLabel("E-mail").fill("ms-auth-nonexistent@example.invalid");
  await page.getByLabel("Hasło", { exact: true }).fill("synthetic-invalid-password");
  await page.getByRole("button", { name: "Zaloguj się", exact: true }).click();
  await expect(page.locator("main [data-slot=alert]")).toContainText("Nie udało się zalogować.");
  await expect(page).toHaveURL(/localhost:3000\/logowanie/);
  await page.goto("/app");
  await expect(page).toHaveURL(/\/logowanie$/);
});

test("Auth: nieprawidłowe cookie nie daje dostępu do konta", async ({ context, page }) => {
  const project = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname.split(".")[0];
  await context.addCookies([{ name: `sb-${project}-auth-token`, value: "invalid-session", domain: "localhost", path: "/" }]);
  await page.goto("/app");
  await expect(page).toHaveURL(/\/logowanie$/);
  await expect(page.getByRole("heading", { name: "Moje konto" })).toHaveCount(0);
});

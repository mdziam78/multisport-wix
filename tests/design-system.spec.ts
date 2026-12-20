import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const width of [360, 768, 1440]) {
  test(`ENERGY: ${width}px, kontrast i dostępność`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    const externalFonts: string[] = [];
    page.on("request", (request) => {
      if (/fonts\.(googleapis|gstatic)\.com/.test(request.url()))
        externalFonts.push(request.url());
    });
    await page.goto("/design-system");
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Mniej tarcia.Więcej energii.",
    );
    await expect(page.locator("main section")).toHaveCount(12);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(
      await page
        .locator(".energy")
        .evaluate((node) => getComputedStyle(node).fontFamily),
    ).toContain("Manrope");
    expect(externalFonts).toEqual([]);
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(
      result.violations.map(({ id, nodes }) => ({
        id,
        targets: nodes.map((node) => node.target),
      })),
    ).toEqual([]);
    await page.screenshot({
      path: test.info().outputPath(`energy-${width}.png`),
      fullPage: true,
    });
  });
}

test("dialog: nazwa, pułapka focusu, Esc i powrót focusu", async ({ page }) => {
  await page.goto("/design-system");
  const trigger = page.getByRole("button", {
    name: "Otwórz przykładowy dialog",
  });
  await trigger.click();
  const dialog = page.getByRole("dialog", {
    name: "Mały krok. Dobry początek.",
  });
  await expect(dialog).toBeVisible();
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press(i % 2 ? "Shift+Tab" : "Tab");
    expect(
      await dialog.evaluate((node) => node.contains(document.activeElement)),
    ).toBe(true);
  }
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(result.violations.map((violation) => violation.id)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
});

test("formularz: opis błędu, focus i odpowiedź bez zapisu", async ({
  page,
}) => {
  await page.goto("/design-system");
  const form = page.getByRole("form", {
    name: "Przykładowy formularz trenera",
  });
  const input = form.getByLabel("Nazwa działalności");
  await input.fill("");
  await form.getByRole("button", { name: "Sprawdź dane" }).click();
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(input).toBeFocused();
  await expect(form.getByText("Wpisz co najmniej 2 znaki.")).toBeVisible();
  await input.fill("Studio dobrego ruchu");
  await form.getByRole("button", { name: "Sprawdź dane" }).click();
  await expect(
    form.getByText("Żadne dane nie zostały zapisane.", { exact: false }),
  ).toBeVisible();
  await page.locator("#example-checkbox").check();
  await expect(page.locator("#example-checkbox")).toBeChecked();
  await page.locator("#example-select").selectOption({ label: "Pilates" });
  await expect(page.locator("#example-select")).toHaveValue("Pilates");
});

test("focus i ograniczony ruch", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/design-system");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Przejdź do treści" }),
  ).toBeFocused();
  const button = page.getByRole("button", { name: "Wypróbuj stan ładowania" });
  await button.focus();
  const styles = await button.evaluate((node) => ({
    outline: getComputedStyle(node).outlineStyle,
    duration: parseFloat(getComputedStyle(node).transitionDuration),
  }));
  expect(styles.outline).toBe("solid");
  expect(styles.duration).toBeLessThan(0.002);
});

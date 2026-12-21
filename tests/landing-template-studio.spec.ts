import { expect, test } from "@playwright/test";

test("template studio switches real themes, palette and preview device", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const section = page.locator("#szablony");
  const preview = section.getByTestId("studio-preview");
  await expect(preview).toHaveAttribute("data-style", "power");
  await expect(preview).toHaveAttribute("data-device", "desktop");
  await section.getByRole("radio", { name: /BALANCE/ }).check();
  await expect(preview).toHaveAttribute("data-style", "balance");
  await expect(preview).toHaveAttribute("data-color", "Szałwia");
  await section.getByRole("radio", { name: "Terakota" }).check();
  await expect(preview).toHaveAttribute("data-color", "Terakota");
  await expect(preview.locator(".studio-demo-copy .studio-demo-action")).toHaveCSS("background-color", "rgb(164, 77, 53)");
  await section.getByRole("radio", { name: /ELITE/ }).check();
  await expect(preview).toHaveAttribute("data-style", "elite");
  await expect(preview).toHaveAttribute("data-color", "Złoto");
  await section.getByRole("button", { name: "Mobile" }).click();
  await expect(preview).toHaveAttribute("data-device", "mobile");
  await expect.poll(async () => (await preview.boundingBox())?.width ?? 999).toBeLessThanOrEqual(340);
  await section.getByRole("button", { name: "Desktop" }).click();
  await expect(preview).toHaveAttribute("data-device", "desktop");
  await expect(section.getByRole("button", { name: "Wybieram ten styl" })).toBeDisabled();
});

test("studio starts in mobile preview on narrow screens without page overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const section = page.locator("#szablony");
  const preview = section.getByTestId("studio-preview");
  await expect(preview).toHaveAttribute("data-device", "mobile");
  await section.getByRole("button", { name: "Desktop" }).click();
  await expect(preview).toHaveAttribute("data-device", "desktop");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await expect.poll(() => section.locator(".studio-canvas").evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  await section.getByRole("button", { name: "Mobile" }).click();
  await expect(preview).toHaveAttribute("data-device", "mobile");
});

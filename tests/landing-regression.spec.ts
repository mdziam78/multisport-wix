import { expect, test } from "@playwright/test";

for (const width of [360, 768, 1024, 1440, 1920]) {
  test(`landing layout at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.locator("main > section")).toHaveCount(9);
    await expect(page.locator(".landing-footer")).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const cards = await page.locator(".how-demo").evaluateAll(nodes => nodes.map(node => {
      const box = node.getBoundingClientRect();
      return { bottom: box.bottom, height: box.height, content: node.scrollHeight, client: node.clientHeight };
    }));
    expect(cards).toHaveLength(3);
    const cta = await page.locator(".how-cta").boundingBox();
    expect(cta).not.toBeNull();
    for (const card of cards) {
      expect(card.height).toBeGreaterThan(100);
      expect(card.content).toBeLessThanOrEqual(card.client + 2);
    }
    const lastCard = Math.max(...cards.map(card => card.bottom));
    const ctaTop = await page.locator(".how-cta").evaluate(el => el.getBoundingClientRect().top);
    expect(ctaTop).toBeGreaterThanOrEqual(lastCard);
    if (width >= 1200) {
      await expect(page.getByRole("navigation", { name: "Nawigacja główna" })).toBeVisible();
    } else {
      await page.getByRole("button", { name: "Otwórz menu" }).click();
      await expect(page.getByRole("navigation", { name: "Nawigacja mobilna" })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("navigation", { name: "Nawigacja mobilna" })).not.toBeVisible();
    }
    await expect(page.locator(".landing-device-laptop")).toHaveCSS("animation-name", "none");
    const broken = await page.locator(".landing-footer a[href^='#']").evaluateAll(links => links.filter(link => !document.getElementById(link.getAttribute("href")!.slice(1))).map(link => link.getAttribute("href")));
    expect(broken).toEqual([]);
  });
}

test("FAQ, footer anchors and keyboard navigation", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const faq = page.locator("#faq");
  await expect(faq.locator("details")).toHaveCount(6);
  await expect(faq.locator("details[open]")).toHaveCount(1);
  const second = faq.locator("details").nth(1);
  await second.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(second).toHaveAttribute("open", "");
  await expect(faq.locator("details[open]")).toHaveCount(1);
  await second.locator("summary").click();
  await expect(faq.locator("details[open]")).toHaveCount(0);
  for (const [label, hash] of [["Jak to działa", "#jak-to-dziala"], ["Szablony", "#szablony"], ["Cennik", "#cennik"], ["FAQ", "#faq"]]) {
    await page.getByRole("navigation", { name: "Nawigacja stopki" }).getByRole("link", { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(hash + "$"));
    await expect.poll(async () => page.locator(hash).evaluate(el => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(75);
  }
});

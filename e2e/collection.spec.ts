import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
const editions = {
  "birthday-memory-book": "fern",
  "birthday-film": "noir",
  "birthday-bash": "soda",
  "wedding-sacred": "maroon",
  "wedding-bloom": "peony",
  "wedding-editorial": "champagne",
};
for (const [key, palette] of Object.entries(editions)) {
  test(key, async ({ page, baseURL, browser }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    const wedding = key.startsWith("wedding");
    const kind = wedding ? "wedding" : "birthday";
    await page.goto("/templates?occasion=" + kind);
    await expect(page.locator(".collection-item")).toHaveCount(4);
    const card = page
      .locator(".collection-item")
      .filter({ has: page.locator('[href$="/' + key + '/play"]') });
    await card.locator(".poster").click();
    await expect(page.locator(".open-object")).toBeVisible();
    await page.getByText("← Back").click();
    await page.locator(".detail .btn").click();
    const fill = (name: string, value: string) =>
      page.locator('[name="' + name + '"]').fill(value);
    const next = () => page.locator(".bar .btn").click();
    if (wedding) {
      await fill("first", "Asha");
      await fill("second", "Dev");
      await fill("weddingDate", "2031-11-18");
      await fill("time", "16:30");
      await fill("venue", "Patan, Nepal");
      await fill("directionsUrl", "https://example.org/garden");
    } else {
      await fill("recipientName", "Maya");
      await fill("senderName", "Isha");
      await fill("date", "2028-06-24");
    }
    await next();
    const message = wedding
      ? "It all started in Patan. Come celebrate our next chapter with us."
      : "Here’s to our kitchen discos, your laugh and all the years ahead.";
    await fill("message", message);
    if (key === "wedding-editorial")
      await fill("story", "We met in a bookshop.");
    if (!wedding) await fill("closingMessage", "Love you always");
    await next();
    await page
      .locator("[type=file]")
      .setInputFiles(resolve("apps/web/public/" + kind + ".webp"));
    await expect(page.locator(".memory .tools")).toBeVisible();
    await next();
    await expect(page.getByRole("radio")).toHaveCount(2);
    if (key === "wedding-sacred") {
      const motifs = page.getByLabel("Show lotus and mandala motifs");
      await motifs.uncheck();
      await expect(page.locator(".editor-nav")).toContainText("Saved");
      await page.reload();
      await expect(motifs).not.toBeChecked();
      await motifs.check();
    }
    await page.locator("[value=" + palette + "]").check();
    await next();
    await expect(page.locator(".open-preview")).toBeVisible();
    await page.reload();
    await page.locator(".open-preview").click();
    await expect(
      page.locator("." + key + "." + palette + " .open-object"),
    ).toBeVisible();
    await page.locator(".open-object").click();
    await expect(page.locator(".at-title")).toContainText(
      wedding ? "Asha" : "Maya",
    );
    await page.getByText("← Editor").click();
    const suggestion = wedding ? "asha-and-dev-wedding" : "happy-birthday-maya";
    await expect(page.locator("#slug")).toHaveValue(suggestion);
    const feedback = page.locator("#link-feedback");
    await expect(feedback).toHaveText(/Available|taken/);
    if ((await feedback.textContent())?.includes("taken")) {
      await expect(page.locator(".bar .btn")).toBeDisabled();
      await feedback.getByRole("button", { name: "Use " + suggestion }).click();
      await expect(feedback).toContainText("Available");
    }
    const chosen = await page.locator("#slug").inputValue();
    expect(chosen).toMatch(new RegExp("^" + suggestion + "(-[0-9]+)?$"));
    await next();
    await expect(page.getByLabel("Public link")).toBeVisible();
    const url = await page.getByLabel("Public link").inputValue();
    expect(url).toBe(baseURL + "/" + chosen);
    const guest = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
      hasTouch: true,
    });
    try {
      const p = await guest.newPage();
      p.on("pageerror", (err) => errors.push(err.message));
      await p.goto(url);
      // Wait for the interactive player before resizing the server-rendered cover.
      await expect(p.locator('.film[aria-busy="false"]')).toBeVisible();
      await expect(p.locator(".open-object")).toHaveCount(1);
      await expect(
        p.locator("." + key + "." + palette + " .open-object"),
      ).toBeVisible();
      const scenes = [
        "cover",
        "title",
        ...(["birthday-bash", "wedding-sacred", "wedding-editorial"].includes(
          key,
        )
          ? ["note", "memory"]
          : ["memory", "note"]),
        ...(wedding ? ["details"] : key === "birthday-bash" ? ["cake"] : []),
        "finale",
      ];
      for (const scene of scenes) {
        await expect(p.locator(".at-" + scene)).toBeVisible();
        if (scene === "title" && key === "wedding-editorial")
          await expect(p.locator(".script-text")).toHaveText(
            "We met in a bookshop.",
          );
        if (scene === "memory") {
          const img = p.locator(".mount img");
          await expect(img).toBeVisible();
          expect(
            await img.evaluate((e: HTMLImageElement) => e.naturalWidth),
          ).toBeGreaterThan(0);
          await expect(img).toHaveAttribute(
            "src",
            /\/api\/v1\/media\/.+size=mobile/,
          );
        }
        if (scene === "note")
          await expect(p.locator(".script-text")).toHaveText(message);
        if (scene === "details") {
          await expect(p.locator(".event-card")).toContainText("Patan, Nepal");
          await expect(p.locator(".event-card")).toContainText("16:30");
          await expect(p.locator(".directions")).toHaveAttribute(
            "href",
            "https://example.org/garden",
          );
          await expect(p.getByRole("timer")).toBeVisible();
        }
        if (scene === "finale")
          await expect(p.locator(".stage")).toContainText(
            wedding ? "Asha" : "Isha",
          );
        for (const width of [360, 430, 1360, 390]) {
          await p.setViewportSize({ width, height: width === 360 ? 740 : 844 });
          await p.evaluate(() => document.fonts.ready);
          expect(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          ).toBeTruthy();
          const cropped = await p.locator(".stage").evaluate((s) =>
            Array.from(
              s.querySelectorAll(
                "h1,h2,.script-text,.issue,.garden-names,.event-card,.dedication",
              ),
            )
              .filter(
                (n) =>
                  n.getBoundingClientRect().left < 0 ||
                  n.getBoundingClientRect().right > innerWidth + 1,
              )
              .map((n) => n.className),
          );
          expect(cropped, scene + " @ " + width).toEqual([]);
          if (process.env.CAPTURE)
            await p.screenshot({
              path: resolve(
                process.env.CAPTURE,
                key,
                scene + "-" + width + ".jpg",
              ),
              quality: 90,
            });
        }
        await p
          .locator(
            scene === "cover"
              ? ".open-object"
              : scene === "cake"
                ? ".cake-tap"
                : ".continue-film",
          )
          .tap();
      }
      await expect(p.locator(".open-object")).toBeVisible();
      await p.emulateMedia({ reducedMotion: "no-preference" });
      await p.reload();
      await expect(p.locator('.film[aria-busy="false"]')).toBeVisible();
      await p.locator(".open-object").tap();
      await expect(p.locator(".at-title")).toBeVisible();
      await p.getByLabel("Replay", { exact: true }).tap();
      await expect(p.locator(".open-object")).toBeVisible();
      expect(errors).toEqual([]);
    } finally {
      await guest.close();
    }
  });
}

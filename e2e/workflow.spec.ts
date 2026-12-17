import { test, expect, type Page } from "@playwright/test";
import { resolve } from "node:path";
const file = (name: string) => resolve("apps/web/public/" + name + ".webp");
async function layout(p: Page, width: number) {
  await p.setViewportSize({ width, height: 812 });
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBe(true);
}
async function play(p: Page, wedding: boolean) {
  await p.locator(".open-object").click();
  await expect(
    p.locator(wedding ? ".at-couple" : ".at-birthday"),
  ).toBeVisible();
  await p.locator(".continue-film").click();
  await expect(p.locator(".script-text")).toContainText("Our <special> day");
  await p.locator(".continue-film").click();
  await expect(p.locator(".print img")).toBeVisible();
  await p.locator(".continue-film").click();
  await expect(p.locator('.print img[alt="Cake"]')).toBeVisible();
  await p.locator(".continue-film").click();
  if (!wedding) await p.locator(".cake-object").click();
  await expect(p.locator(wedding ? ".event-card" : ".closing")).toBeVisible();
  await p.getByLabel("Replay", { exact: true }).click();
  await expect(p.locator(".open-object")).toBeVisible();
}
for (const wedding of [false, true])
  test(
    wedding ? "Wedding" : "Birthday",
    async ({ page: p, browser, baseURL }) => {
      const errors: string[] = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("console", (m) => {
        if (
          m.type() === "error" &&
          /content.security.policy|hydration/i.test(m.text())
        )
          errors.push(m.text());
      });
      // Simulate a device that refuses sharing and clipboard access.
      await p.addInitScript(() => {
        Object.defineProperty(navigator, "clipboard", { value: undefined });
        Object.defineProperty(navigator, "share", {
          value: async ({ url }: ShareData) => {
            document.body.dataset.attemptedShare = url;
            throw new Error("Sharing unavailable");
          },
        });
      });
      await p.goto("/");
      await p.locator(".lead .btn").click();
      await p
        .locator(wedding ? ".occasion.WEDDING" : ".occasion.BIRTHDAY")
        .filter({ visible: true })
        .click();
      await p.locator("article .btn").first().click();
      await p.locator(".demo").focus();
      await p.keyboard.press("Enter");
      await expect(p.locator(".demo .story")).toBeVisible();
      await p.locator(".detail .btn").click();
      await expect(p.locator("form")).toBeVisible();
      for (const width of [1360, 768, 430, 390, 360]) await layout(p, width);
      const next = () => p.locator(".bar .btn").click();
      const fill = (name: string, v: string) =>
        p.locator('[name="' + name + '"]').fill(v);
      if (wedding) {
        await fill("first", "Jamie");
        await fill("second", "River");
        await fill("weddingDate", "2032-05-21");
        await fill("time", "14:30");
        await fill("venue", "The Garden");
      } else {
        await fill("recipientName", "Maya");
        await fill("senderName", "Oli");
      }
      await next();
      await fill("message", "First version");
      await expect(p.locator(".editor-nav")).toContainText("Saved");
      await p.route("**/api/editor/*", (r) =>
        r.request().method() === "PATCH"
          ? r.fulfill({ status: 503, json: { error: { message: "Offline" } } })
          : r.continue(),
      );
      await fill("message", "Our <special> day");
      await expect(
        p.locator("[role=alert]").filter({ hasText: "Save failed" }),
      ).toContainText("Offline");
      await p.unroute("**/api/editor/*");
      await p.getByText("Retry", { exact: true }).click();
      await expect(p.locator(".editor-nav")).toContainText("Saved");
      await p.reload();
      await expect(p.locator("textarea")).toHaveValue("Our <special> day");
      await next();
      const input = p.locator("[type=file]");
      await input.setInputFiles([file("birthday"), file("wedding")]);
      await p.getByLabel("Move photo 2 up").click();
      await expect(p.locator(".sr-only")).toContainText("position 1");
      await input.setInputFiles({
        name: "bad.png",
        mimeType: "image/png",
        buffer: Buffer.from("invalid"),
      });
      await expect(p.locator(".memory [role=alert]")).toBeVisible();
      await p.locator(".memory").last().getByText("Remove").click();
      await p.getByLabel("Photo 2 alt text").fill("Cake");
      await p.getByText("Save description").click();
      await expect(p.locator(".bar .btn")).toBeEnabled();
      const first = await p
        .locator(".memory .thumb")
        .first()
        .getAttribute("style");
      await p.reload();
      await expect(p.locator(".memory .thumb").first()).toHaveAttribute(
        "style",
        first!,
      );
      await next();
      await p.locator(wedding ? "[value=garden]" : "[value=midnight]").check();
      await next();
      await expect(p.locator(".open-preview")).toBeVisible();
      await p.reload();
      await expect(p.locator(".summary").last()).toContainText(
        wedding ? "Garden Romance" : "Midnight Magic",
      );
      await p.locator(".open-preview").click();
      await play(p, wedding);
      const id = p.url().split("/").pop();
      const guest = await browser.newContext({
        baseURL,
        reducedMotion: "reduce",
        viewport: { width: 360, height: 800 },
      });
      const path = "/api/editor/" + id;
      const draft = (await (await p.request.get(path)).json()).data;
      expect(draft.editToken).toBeUndefined();
      expect((await guest.request.get(path)).status()).toBe(401);
      expect(
        (
          await guest.request.patch(path, {
            headers: { origin: baseURL!, "x-dearly": "editor" },
            data: { title: "Changed" },
          })
        ).status(),
      ).toBe(401);
      expect((await guest.request.get(draft.media[0].url)).status()).toBe(401);
      await p.getByText("← Editor").click();
      await next();
      const url = baseURL + "/c/" + draft.slug;
      await expect(p.locator(".done input")).toHaveValue(url);
      if (process.env.MEASURE === "1")
        await p.screenshot({
          path: `/tmp/success-${wedding}.jpg`,
          fullPage: true,
        });
      await p.getByRole("button", { name: "Share", exact: true }).click();
      await expect(p.locator("body")).toHaveAttribute(
        "data-attempted-share",
        url,
      );
      await expect(p.locator(".done [role=status]")).toContainText(
        "Link selected",
      );
      await p.getByRole("button", { name: "Copy link" }).click();
      expect(
        await p
          .locator(".done input")
          .evaluate((element: HTMLInputElement) =>
            element.value.slice(
              element.selectionStart ?? 0,
              element.selectionEnd ?? 0,
            ),
          ),
      ).toBe(url);
      const html = await (await guest.request.get(url)).text();
      expect(html).toContain("og:image");
      expect(html).toContain("summary_large_image");
      expect(html).not.toContain("editTokenHash");
      const recipient = await guest.newPage();
      await recipient.goto(url);
      await expect(recipient.locator("link[rel=canonical]")).toHaveAttribute(
        "href",
        url,
      );
      await expect(
        recipient.locator("meta[name=robots]").first(),
      ).toHaveAttribute("content", /noindex/);
      const meta = await recipient
        .locator("meta")
        .evaluateAll((nodes) =>
          nodes.map((n) => n.getAttribute("content")).join(" "),
        );
      expect(meta).not.toMatch(/Maya|Jamie|Our <special>|\/media\//i);
      await play(recipient, wedding);
      await expect(recipient.locator(".open-object")).toBeVisible();
      await recipient.emulateMedia({ reducedMotion: "no-preference" });
      await recipient.reload();
      await recipient.locator(".open-object").click();
      await recipient.setViewportSize({ width: 812, height: 390 });
      await expect(
        recipient.locator(wedding ? ".at-couple" : ".at-birthday"),
      ).toBeVisible({ timeout: 8000 });
      await layout(recipient, 430);
      await recipient.emulateMedia({ reducedMotion: "reduce" });
      await p.getByText("Return to editing").click();
      await p.getByLabel("Edit Message").click();
      await fill("message", "Updated invitation");
      await next();
      await next();
      await expect(p.locator(".done input")).toHaveValue(url);
      await recipient.reload();
      await recipient.locator(".open-object").click();
      await recipient.locator(".continue-film").click();
      await expect(recipient.locator(".script-text")).toContainText(
        "Updated invitation",
      );
      p.once("dialog", (dialog) => dialog.accept());
      await p.getByRole("button", { name: "Delete celebration" }).click();
      await p.waitForURL("**/manage");
      await recipient.reload();
      await expect(recipient.locator(".film-notice")).toContainText(
        "isn’t available",
      );
      expect((await guest.request.get(draft.media[0].url)).status()).toBe(404);
      await guest.close();
      expect(errors).toEqual([]);
    },
  );
test("Invalid links and privacy", async ({ page }) => {
  await page.goto("/c/invalid");
  await expect(page.locator(".film-notice")).toContainText("isn’t available");
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: "Privacy" })).toBeVisible();
});

import { test, expect, type Page } from "@playwright/test";
import { resolve } from "node:path";

const message = "Join us for a garden party with cake, lemonade and live music!";
const map = "https://example.org/garden";
const guests = {
  "birthday-cinematic": "Sarah",
  "birthday-memory-book": "Mira",
  "birthday-film": "Rowan",
  "birthday-bash": "Leo",
};
async function layout(page: Page, width: number, shot?: string) {
  await page.setViewportSize({ width, height: width < 400 ? 780 : 900 });
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if (shot && process.env.PARTY_CAPTURE)
    await page.screenshot({ path: process.env.PARTY_CAPTURE + "/" + shot + "-" + width + ".png" });
}

for (const [key, name] of Object.entries(guests)) {
  test(key + " invitation", async ({ page, browser, baseURL }) => {
    const primary = key === "birthday-cinematic";
    const photo = key === "birthday-film";
    const directions = key !== "birthday-memory-book";
    const slug = name.toLowerCase() + "-birthday-invitation";
    const next = () => page.locator(".bar .btn").click();
    const input = (key: string) => page.locator('[name="' + key + '"]');
    const invite = page.getByRole("radio", { name: /Birthday Invitation/ });
    const shortcut = (p: Page) => p.locator(".film-tools").getByRole("button", { name: "Party details" });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/create/birthday?template=" + key);
    await invite.check();
    await input("recipientName").fill(name);
    await input("senderName").fill("Avery");
    if (primary) {
      await next();
      await expect(page.getByText("Choose a valid party date.")).toBeVisible();
      await expect(page.getByText("Enter a venue or address.")).toBeVisible();
    }
    await input("eventDate").fill("2032-05-22");
    await input("time").fill("16:30");
    await input("timezone").selectOption("America/New_York");
    await input("venue").fill("Rose Garden, Brooklyn");
    if (directions) await input("directionsUrl").fill(map);
    if (primary) {
      await expect(page.locator("form").getByRole("alert")).toHaveCount(0);
      await expect(page.locator('form [aria-invalid="true"]')).toHaveCount(0);
      await page.getByRole("radio", { name: /Birthday Surprise/ }).check();
      await expect(input("venue")).toHaveCount(0);
      await invite.check();
      await expect(input("venue")).toHaveValue("Rose Garden, Brooklyn");
      await page.evaluate(() => window.scrollTo(0, 0));
      for (const width of [1440, 320, 390]) await layout(page, width, "editor");
      await page.locator(".party-intro").evaluate(el => el.scrollIntoView());
      await layout(page, 390, "party-fields");
    }
    await next();
    await input("message").fill(message);
    await expect(page.locator(".editor-nav")).toContainText("Saved");
    await page.reload();
    await expect(input("message")).toHaveValue(message);
    await page.getByLabel("Go back").click();
    await expect(invite).toBeChecked();
    await expect(input("eventDate")).toHaveValue("2032-05-22");
    await expect(input("timezone")).toHaveValue("America/New_York");
    await expect(input("directionsUrl")).toHaveValue(directions ? map : "");
    await next();
    await next();
    if (photo) {
      await page.locator("[type=file]").setInputFiles(resolve("apps/web/public/birthday.webp"));
      await expect(page.locator(".memory .tools")).toBeVisible();
    }
    await next();
    await next();
    await expect(page.locator("#slug")).toHaveValue(slug);
    await expect(page.locator(".summary").first()).toContainText("Rose Garden, Brooklyn");
    await page.locator(".open-preview").click();
    async function checkDetails(p: Page) {
      const card = p.locator(".party-card");
      await expect(card).toContainText(name + "’s birthday");
      await expect(card).toContainText(message);
      await expect(card).toContainText("22 May 2032");
      await expect(card).toContainText("16:30 · America/New York");
      await expect(card).toContainText("Rose Garden, Brooklyn");
      await expect(card.getByRole("timer")).toBeVisible();
      if (directions) await expect(card.locator(".directions")).toHaveAttribute("href", map);
      else await expect(card.locator(".directions")).toHaveCount(0);
    }
    await shortcut(page).click();
    await checkDetails(page);
    await page.getByText("← Editor").click();
    await expect(page.locator("#slug")).toHaveValue(slug);
    await next();
    const url = baseURL + "/" + slug;
    await expect(page.getByLabel("Public link")).toHaveValue(url);
    const guest = await browser.newPage({
      hasTouch: true, reducedMotion: "reduce", timezoneId: "Asia/Tokyo",
      viewport: { width: 390, height: 844 },
    });
    guest.on("pageerror", (e) => errors.push(e.message));
    try {
      await guest.clock.setFixedTime(new Date("2032-05-10T18:15:00Z"));
      await guest.goto(url);
      await shortcut(guest).tap();
      await checkDetails(guest);
      await expect(guest.locator(".countdown b")).toHaveText(["12", "02", "15", "00"]);
      for (const width of [1440, 320, 360, 390]) {
        await layout(guest, width, key);
        expect(await guest.locator(".party-card").evaluate((card) =>
          [card, ...card.children].every(el => el.getBoundingClientRect().left >= -1 &&
            el.getBoundingClientRect().right <= innerWidth + 1))).toBe(true);
      }
      await guest.getByLabel("Replay", { exact: true }).tap();
      await guest.locator(".open-object").tap();
      const advance = () => guest.locator(".continue-film").tap();
      await advance();
      if (photo) {
        await expect(guest.locator(".print img")).toBeVisible();
        await advance();
      }
      await checkDetails(guest);
      await advance();
      if (primary) await guest.locator(".cake-object").tap();
      if (key === "birthday-bash") await guest.locator(".cake-tap").tap();
      await expect(guest.locator(primary ? ".closing" : ".at-finale")).toBeVisible();
      await guest.clock.setFixedTime(new Date("2032-05-22T20:31:00Z"));
      await guest.emulateMedia({ reducedMotion: "no-preference" });
      await guest.reload();
      await shortcut(guest).click();
      await expect(guest.locator(".party-card")).toContainText("Rose Garden");
      await expect(guest.getByRole("timer")).toHaveCount(0);
      expect(errors).toEqual([]);
    } finally {
      await guest.close();
    }
  });
}

import { expect, test } from "@playwright/test";

test("a private code moves editing access and a public link never does", async ({ page, browser, baseURL }) => {
  const problems: string[] = [];
  page.on("pageerror", e => problems.push(e.message));
  page.on("console", m => {
    if (m.type() === "error" && /hydration|content.security.policy/i.test(m.text())) problems.push(m.text());
  });
  await page.goto("/create/birthday?template=birthday-memory-book");
  await page.locator('[name="recipientName"]').fill("Raven");
  await page.locator('[name="senderName"]').fill("Ira");
  const phone = page.frameLocator("iframe.phone");
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(phone.locator(".linen")).toContainText("Raven");
  await page.getByText("← Back to editing").click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(phone.locator(".linen")).toContainText("Raven");
  const next = () => page.locator(".bar .btn").click();
  await next();
  await page.locator('[name="message"]').fill("Our garden memories");
  await expect(phone.locator(".script-text")).toHaveText("Our garden memories");
  await next();
  await next();
  await page.locator("[value=fern]").check();
  await expect(phone.locator(".birthday-memory-book.fern")).toBeVisible();
  await next();
  await page.locator("#slug").fill("garden-memories");
  await next();
  await expect(page.getByLabel("Public link")).toHaveValue(baseURL + "/garden-memories");
  await page.getByText("Save a private recovery code").click();
  await page.getByText("Generate new code").click();
  const privateCode = page.getByLabel("Private recovery code");
  await expect(privateCode).toBeVisible();
  const code = await privateCode.inputValue();
  const edit = await page.getByText("Return to editing").getAttribute("href");
  const id = new URL(edit!, baseURL).searchParams.get("id");
  const owner = "/api/editor/" + id;
  const other = await browser.newPage({ baseURL });
  try {
    const recipient = await other.goto("/garden-memories");
    expect((await recipient!.text()).includes(code)).toBe(false);
    expect((await other.request.get(owner)).status()).toBe(401);
    const headers = { origin: baseURL!, "x-dearly": "editor" };
    expect((await other.request.post(owner + "/recovery", { headers })).status()).toBe(401);
    expect((await other.request.post("/api/editor/recover", {
      headers: { ...headers, origin: "https://example.org" }, data: { code },
    })).status()).toBe(403);
    await other.goto("/manage");
    await other.getByText("Recover editing access").click();
    const recover = other.getByRole("button", { name: "Recover celebration" });
    await other.getByLabel("Private recovery code").fill("garden-memories");
    await recover.click();
    await expect(other.locator("form [role=alert]")).toBeVisible();
    await other.getByLabel("Private recovery code").fill(code);
    let tokenExposed: boolean | undefined;
    await other.route("**/api/editor/recover", async route => {
      const response = await route.fetch();
      tokenExposed = "editToken" in (await response.json()).data;
      await route.fulfill({ response });
    });
    await recover.click();
    await expect(other.locator(".live-note")).toBeVisible();
    expect(tokenExposed).toBe(false);
    expect(other.url().includes(code)).toBe(false);
    expect((await page.request.get(owner)).status()).toBe(401);
    expect((await page.request.post("/api/editor/recover", { headers, data: { code } })).status()).toBe(401);
    await other.getByLabel("Edit Message").click();
    await other.locator("textarea").fill("Recovered and edited");
    await other.locator(".bar .btn").click();
    await expect(other.locator(".summary").nth(1)).toContainText("Recovered and edited");
    await expect(other.locator(".link-preview")).toContainText("/garden-memories");
    other.once("dialog", d => d.accept());
    await other.getByText("Delete celebration").click();
    await other.waitForURL("**/manage");
    expect((await page.request.get("/garden-memories")).status()).toBe(404);
    expect(problems).toEqual([]);
  } finally {
    await other.close();
  }
});

test("a recovered draft stays private and accessible alongside local work", async ({ page, browser, baseURL }) => {
  const headers = { origin: baseURL!, "x-dearly": "editor" };
  const response = await page.request.post("/api/editor", {
    headers,
    data: {
      title: "Draft",
      type: "BIRTHDAY",
      templateKey: "birthday-bash",
      content: { recipientName: "Ari", senderName: "Ali", message: "Happy birthday!" },
    },
  });
  expect(response.status()).toBe(201);
  const { data: draft } = await response.json();
  const path = "/api/editor/" + draft.id;
  const issued = await page.request.post(path + "/recovery", { headers });
  const { data: { code } } = await issued.json();
  const other = await browser.newPage({ baseURL });
  try {
    await other.goto("/manage");
    await other.evaluate(() => localStorage.setItem("dearly:birthday-bash", "local-work"));
    await other.getByText("Recover editing access").click();
    await other.getByLabel("Private recovery code").fill(code);
    await other.getByRole("button", { name: "Recover celebration" }).click();
    await expect(other.locator(".summary").first()).toContainText("Ari");
    expect(await other.evaluate(() => localStorage.getItem("dearly:birthday-bash"))).toBe("local-work");
    await other.goto("/manage");
    await expect(other.getByText("Resume draft")).toBeVisible();
    await expect(other.getByText("Open celebration")).toHaveCount(0);
    await other.getByText("Resume draft").click();
    await other.locator(".open-preview").click();
    await expect(other.locator(".open-object")).toBeVisible();
    await other.getByText("← Editor").click();
    await expect(other.locator(".summary").first()).toContainText("Ari");
    expect((await page.request.get(path)).status()).toBe(401);
    expect((await other.request.delete(path, { headers })).status()).toBe(200);
  } finally {
    await other.close();
  }
});

import { chromium } from "@playwright/test";
if (process.env.DEARLY_E2E !== "isolated")
  throw Error("Use MEASURE=1 pnpm e2e");
const base = "http://localhost:3011";
const b = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || undefined,
});
try {
  const context = await b.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const rec = await context.request.post(base + "/api/editor", {
    headers: { origin: base, "x-dearly": "editor" },
    data: {
      type: "BIRTHDAY",
      title: "Test",
      templateKey: "birthday-cinematic",
      content: {
        recipientName: "Maya",
        senderName: "Ari",
        message: "Happy birthday!",
      },
    },
  });
  if (!rec.ok()) throw Error("Test backend unavailable");
  const { data } = await rec.json();
  const publication = await context.request.post(
    base + "/api/editor/" + data.id + "/publish",
    {
      headers: { origin: base, "x-dearly": "editor" },
      data: { slug: "measurement-birthday" },
    },
  );
  if (!publication.ok()) throw Error("Could not publish performance fixture");
  const { data: published } = await publication.json();
  const recipient = "/" + published.slug;
  for (const path of [
    "/",
    "/create/birthday?template=birthday-cinematic",
    recipient,
  ]) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } });
    const c = await p.context().newCDPSession(p);
    await c.send("Performance.enable");
    await p.addInitScript(() => {
      window.shift = 0;
      new PerformanceObserver((l) =>
        l.getEntries().forEach((e) => {
          if (!e.hadRecentInput) window.shift += e.value;
        }),
      ).observe({ type: "layout-shift", buffered: true });
    });
    const response = await p.goto(base + path);
    if (!response?.ok()) throw Error("Measurement page unavailable");
    await p.waitForTimeout(1600);
    await p
      .locator(
        path === "/"
          ? ".occasion.BIRTHDAY"
          : path === recipient
            ? ".open-object"
            : "form",
      )
      .waitFor();
    const metrics = (await c.send("Performance.getMetrics")).metrics;
    const get = (n) => metrics.find((v) => v.name === n).value;
    console.log(
      path.split("/")[1],
      await p.evaluate(() => {
        const r = performance.getEntriesByType("resource");
        return {
          js: r
            .filter((x) => x.name.includes(".js"))
            .reduce((a, x) => a + x.encodedBodySize, 0),
          fonts: r
            .filter((x) => x.name.includes("woff"))
            .reduce((a, x) => a + x.encodedBodySize, 0),
          cls: window.shift,
        };
      }),
      {
        heap: get("JSHeapUsedSize"),
        taskMs: Math.round(1000 * get("TaskDuration")),
      },
    );
    await p.close();
  }
  let runs = [];
  for (let i = 0; i < 12; i++) {
    const t = performance.now();
    const response = await fetch(
      "http://127.0.0.1:4011/api/v1/public/celebrations/" + published.slug,
    );
    if (!response.ok) throw Error("Public endpoint unavailable");
    await response.json();
    runs.push(performance.now() - t);
  }
  runs.sort((a, b) => a - b);
  console.log(
    "API median ms",
    (runs[5] + runs[6]) / 2,
    "upper median",
    runs[6],
  );
} finally {
  await b.close();
}

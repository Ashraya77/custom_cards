import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { type CreatedCelebration } from "@dearly/shared";
import { app } from "../src/app.js";
import { db } from "../src/lib/db.js";
import { env } from "../src/config/env.js";

const name = process.env.DEARLY_TEST_DB ?? "";
if (!/^dearly_test_[a-f0-9]{24}$/.test(name) ||
    new URL(env.DATABASE_URL).pathname !== "/" + name || env.STORAGE_DRIVER !== "local") {
  throw new Error("Run pnpm test to provision an isolated database");
}
const api = request(app);
const prefix = "/api/v1";
const base = prefix + "/celebrations";
const publicBase = prefix + "/public/celebrations/";
async function create() {
  const res = await api.post(base).send({
    type: "BIRTHDAY", title: "Birthday", templateKey: "birthday-bash",
    content: { recipientName: "Ari", senderName: "Sam", message: "Happy birthday!" },
  }).expect(201);
  const record: CreatedCelebration = res.body.data;
  return { ...record, path: base + "/" + record.id, auth: "Bearer " + record.editToken };
}

afterAll(async () => { await db.$disconnect(); });

describe("Personalized links", () => {
  it("rotates, revokes and consumes private recovery codes exactly once", async () => {
    const d = await create();
    const path = d.path + "/recovery";
    const issue = async () => (await api.post(path).set("Authorization", d.auth).expect(200)).body.data.code;
    const use = (code: string) => api.post(prefix + "/recover").send({ code });
    await api.post(path).expect(401);
    await api.delete(path).expect(401);
    const old = await issue();
    const rotated = await issue();
    await use(old).expect(401);
    await api.delete(path).set("Authorization", d.auth).expect(200);
    await use(rotated).expect(401);
    const expired = await issue();
    await db.celebration.update({ where: { id: d.id }, data: { recoveryExpiresAt: new Date(0) } });
    await use(expired).expect(401);
    const code = await issue();
    expect(code).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const row = await db.celebration.findUniqueOrThrow({ where: { id: d.id } });
    expect(row.recoveryHash).toMatch(/^[a-f0-9]{64}$/);
    expect(JSON.stringify(row)).not.toContain(code);
    await api.get(d.path).set("Authorization", "Bearer " + code).expect(401);
    const pair = await Promise.all([use(code), use(code)]);
    expect(pair.map(r => r.status).sort()).toEqual([200, 401]);
    const recovered = pair.find(r => r.status === 200)!.body.data;
    expect(recovered.id).toBe(d.id);
    expect(recovered).not.toHaveProperty("recoveryHash");
    await use(code).expect(401);
    await api.delete(d.path).set("Authorization", d.auth).expect(401);
    await api.post(path).set("Authorization", d.auth).expect(401);
    await api.delete(d.path).set("Authorization", "Bearer " + recovered.editToken).expect(200);
    await use(code).expect(401);
    await use(code).expect(401);
    await use(code).expect(429);
  });

  it("checks without reserving, then handles concurrent claims atomically", async () => {
    const a = await create();
    const b = await create();
    const slug = "our-special-day";
    const check = (value: string) => api.post(prefix + "/links/availability").send({ slug: value });
    const publish = (d: typeof a, value: string) =>
      api.post(d.path + "/publish").set("Authorization", d.auth).send({ slug: value });
    for (const value of ["a", "x".repeat(81), "Templates", "⚡"]) {
      await check(value).expect(400);
      await publish(a, value).expect(400);
    }
    await check(slug).expect(200, { data: { available: true } });
    await check(slug).expect(200, { data: { available: true } });
    const results = await Promise.all([publish(a, " Our -- Special DAY! "), publish(b, slug)]);
    expect(results.map(r => r.status).sort()).toEqual([200, 409]);
    expect(results.find(r => r.status === 409)?.body.error.code).toBe("SLUG_TAKEN");
    const [winner, loser] = results[0]!.status === 200 ? [a, b] : [b, a];
    await check(slug).expect(200, { data: { available: false, alternative: slug + "-2" } });
    await publish(loser, slug).expect(409);
    const draft = await api.get(loser.path).set("Authorization", loser.auth).expect(200);
    expect(draft.body.data).toMatchObject({ status: "DRAFT", slug: null });
    await publish(loser, slug + "-2").expect(200);
    await publish(winner, slug).expect(200);
    await publish(winner, "someone-else").expect(409);
    await api.patch(winner.path).set("Authorization", winner.auth).send({ slug: "other" }).expect(400);
    await api.patch(winner.path).send({ slug: "other" }).expect(401);
    await api.post(winner.path + "/publish").send({ slug: "other" }).expect(401);
    const live = await api.get(publicBase + slug).expect(200);
    const owner = await api.get(winner.path).set("Authorization", winner.auth).expect(200);
    expect(owner.body.data.slug).toBe(slug);
    expect(live.body.data.content).toEqual(owner.body.data.content);
    expect(live.body.data.id).toBeUndefined();
  });

  it("publishes an invitation with a mode-specific link that survives event changes", async () => {
    const draft = await create();
    const content = {
      mode: "INVITATION", recipientName: "Ari", senderName: "Sam",
      message: "Please join us!", eventDate: "2032-05-22", time: "16:30",
      timezone: "Asia/Kathmandu", venue: "The Garden",
    };
    const edit = (data: object) =>
      api.patch(draft.path).set("Authorization", draft.auth).send({ content: data });
    await edit({ ...content, venue: "" }).expect(400);
    await edit(content).expect(200);
    const slug = "ari-birthday-invitation";
    await api.get(publicBase + slug).expect(404);
    const published = await api.post(draft.path + "/publish")
      .set("Authorization", draft.auth).expect(200);
    expect(published.body.data.slug).toBe(slug);
    const changed = { ...content, recipientName: "Arianna", time: "17:00" };
    await edit(changed).expect(200);
    const result = await api.get(publicBase + slug).expect(200);
    expect(result.body.data.content).toEqual(changed);
    await api.get(publicBase + "arianna-birthday-invitation").expect(404);
  });

  it("keeps a previously published opaque identifier readable", async () => {
    const draft = await create();
    const slug = "ABC_def-0123456789ABCDEF";
    await db.celebration.update({ where: { id: draft.id },
      data: { status: "PUBLISHED", publishedAt: new Date(), slug } });
    await api.get(publicBase + slug).expect(200);
    await api.get(publicBase + slug.toLowerCase()).expect(404);
  });

});

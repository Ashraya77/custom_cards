import { readdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";
import request from "supertest";
import sharp from "sharp";
import { mediaLimits, type CreateCelebration, type CreatedCelebration } from "@dearly/shared";
import { app } from "../src/app.js";
import { db } from "../src/lib/db.js";
import { storage } from "../src/storage/index.js";
import { cleanup } from "../src/storage/cleanup.js";
import { env } from "../src/config/env.js";

const name = process.env.DEARLY_TEST_DB ?? "";
if (!/^dearly_test_[a-f0-9]{24}$/.test(name) ||
    new URL(env.DATABASE_URL).pathname !== "/" + name || env.STORAGE_DRIVER !== "local") {
  throw new Error("Run pnpm test to provision an isolated database");
}
const directory = env.LOCAL_STORAGE_DIR;
const api = request(app);
const prefix = "/api/v1";
const base = prefix + "/celebrations";
const publicBase = prefix + "/public/celebrations/";
const birthday = {
  type: "BIRTHDAY", title: "Happy birthday", templateKey: "birthday-cinematic",
  content: { recipientName: "Anu", senderName: "Maya", message: "Make a wish!" },
} satisfies CreateCelebration;
const wedding = {
  type: "WEDDING", title: "Join us", templateKey: "wedding-elegance",
  content: { coupleNames: ["Anu", "Sam"], weddingDate: "2027-03-01", time: "16:30",
    timezone: "Asia/Kathmandu", venue: "Garden", invitationMessage: "Celebrate with us" },
} satisfies CreateCelebration;
const create = async (data: CreateCelebration = birthday) => {
  const res = await api.post(base).send(data).expect(201);
  const record: CreatedCelebration = res.body.data;
  return { ...record, path: base + "/" + record.id, auth: "Bearer " + record.editToken };
};
const photo = sharp({ create: { width: 24, height: 20, channels: 3, background: "pink" } });
const png = await photo.clone().png().toBuffer();
const upload = (draft: Awaited<ReturnType<typeof create>>, image = png, filename = "photo.png") =>
  api.post(draft.path + "/media").set("Authorization", draft.auth).attach("file", image, filename);
afterAll(async () => { await db.$disconnect(); });

describe("Dearly API", () => {
  it("checks database health, security headers and the CORS allowlist", async () => {
    const response = await api.get(prefix + "/health").set("Origin", env.WEB_ORIGIN)
      .expect("Access-Control-Allow-Origin", env.WEB_ORIGIN).expect("X-Content-Type-Options", "nosniff")
      .expect(200);
    expect(response.body).toEqual({ data: { status: "ok" } });
    const untrusted = await api.get(prefix + "/health").set("Origin", "https://example.org");
    expect(untrusted.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("lists all eight templates with their options", async () => {
    const { body } = await api.get(prefix + "/templates").expect(200);
    expect(body.data).toHaveLength(8);
    expect(body.data.slice(0,2)).toMatchObject([
      { id: birthday.templateKey, name: "A Birthday to Remember", customization: { autoplay: true } },
      { id: wedding.templateKey, name: "Forever Begins" },
    ]);
  });

  it("validates occasion and palette on creation and merged updates", async () => {
    const data = {...birthday, templateKey:"birthday-film"} as const;
    await api.post(base).send({...data,settings:{theme:"sage"}}).expect(400);
    const d=await create(data);
    expect(d.settings.theme).toBe("amber");
    const patch=(value:object)=>api.patch(d.path).set("Authorization",d.auth).send(value);
    await patch({templateKey:"wedding-bloom"}).expect(400);
    await patch({settings:{ornaments:false}}).expect(400);
    await api.patch(d.path).set("Authorization",d.auth).send({settings:{theme:"honey"}}).expect(400);
  });

  it("rejects malformed JSON, excessive bodies and invalid occasion data", async () => {
    await api.post(base).type("json").send("{").expect(400);
    await api.post(base).send({ value: "z".repeat(66000) }).expect(413);
    await api.post(base).send({ ...birthday, templateKey: wedding.templateKey }).expect(400);
    await api.post(base).send({ ...birthday, status: "PUBLISHED" }).expect(400);
    await api.post(base).send({ ...wedding, content: { ...wedding.content, timezone: "nope" } }).expect(400);
    await api.post(base).send({ ...wedding, content: { ...wedding.content, directionsUrl: "javascript:bad" } }).expect(400);
  });

  it("creates a draft, returns the secret only once and never returns its hash", async () => {
    const draft = await create();
    expect(draft.status).toBe("DRAFT");
    expect(draft.editToken).toHaveLength(43);
    expect(draft).not.toHaveProperty("editTokenHash");
    const row = await db.celebration.findUniqueOrThrow({ where: { id: draft.id } });
    expect(row.editTokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(JSON.stringify(row)).not.toContain(draft.editToken);
    const { body } = await api.get(draft.path).set("Authorization", draft.auth).expect(200);
    expect(body.data).toMatchObject(birthday);
    expect(JSON.stringify(body)).not.toContain("editToken");
    expect(draft.slug).toBeNull();
    await api.get(publicBase + "happy-birthday-anu").expect(404);
  });

  it("protects every owner route and rejects a different valid token", async () => {
    const a = await create();
    const b = await create();
    await api.get(a.path).expect(401);
    for (const req of [api.get(a.path), api.patch(a.path), api.delete(a.path),
      api.post(a.path + "/media"), api.patch(a.path + "/media/reorder"),
      api.delete(a.path + "/media/" + randomUUID()), api.post(a.path + "/publish")]) {
      await req.set("Authorization", b.auth).expect(401);
    }
    await api.get(publicBase + "happy-birthday-anu").expect(404);
  });

  it("updates wedding content and merges settings without changing the occasion", async () => {
    const draft = await create(wedding);
    const patch = (value: object) => api.patch(draft.path).set("Authorization", draft.auth).send(value);
    await patch({content:{...wedding.content, story:"Our story"}}).expect(400);
    await patch({ type: "BIRTHDAY" }).expect(400);
    await patch({ content: birthday.content }).expect(400);
    await patch({ settings: { theme: "rose" } }).expect(200);
    const { body } = await patch({ title: "Reception", settings: { autoplay: true },
      content: { ...wedding.content, venue: "Hotel" } }).expect(200);
    expect(body.data).toMatchObject({ title: "Reception", settings: { autoplay: true, theme: "rose" },
      content: { venue: "Hotel" } });
  });

  it("checks bytes, declared format, size, and file paths", async () => {
    const draft = await create();
    await upload(draft, Buffer.from("fake photo")).expect(415);
    await upload(draft, png, "fake.jpg").expect(415);
    await upload(draft, Buffer.alloc(mediaLimits.bytes + 1)).expect(413);
    await upload(draft, await photo.clone().gif().toBuffer(), "photo.gif").expect(415);
    expect(() => storage.read("../secret")).toThrow("Invalid object key");
  });

  it("optimizes photos, enforces private delivery, reorders, publishes and deletes", async () => {
    const draft = await create();
    const path = draft.path + "/media";
    const jpeg = await photo.clone().resize(1600,1200,{fit:"fill"}).withExif({ IFD0: { Artist: "private" } }).jpeg().toBuffer();
    const a = (await upload(draft, jpeg, "photo.jpg").field("altText", "Friends").expect(201)).body.data;
    const b = (await upload(draft).expect(201)).body.data;
    const c = (await upload(draft, await photo.clone().webp().toBuffer(), "c.webp").expect(201)).body.data;
    expect(a).toMatchObject({ altText: "Friends", mimeType: "image/webp", width: 1600, height: 1200 });
    const url = new URL(a.url).pathname;
    await api.patch(path + "/" + a.id).send({ altText: "Cake" }).expect(401);
    await api.patch(path + "/" + a.id).set("Authorization", draft.auth).send({ altText: "Cake" }).expect(200);
    await api.get(url).expect(401);
    const image = await api.get(url).set("Authorization", draft.auth).expect(200);
    expect((await sharp(image.body).metadata()).exif).toBeUndefined();
    expect(a).not.toHaveProperty("mobileKey");
    const small = url + "?size=mobile";
    await api.get(small).expect(401);
    const variant = await api.get(small).set("Authorization", draft.auth).expect("Cache-Control", /no-store/).expect(200);
    const metadata = await sharp(variant.body).metadata();
    expect(metadata).toMatchObject({ width: 960, height: 720 });
    expect(metadata.exif).toBeUndefined();
    const reorder = (mediaIds: string[]) => api.patch(path + "/reorder")
      .set("Authorization", draft.auth).send({ mediaIds });
    await reorder([b.id, b.id, a.id]).expect(400);
    await reorder([b.id, a.id]).expect(400);
    await reorder([b.id, a.id, randomUUID()]).expect(400);
    const order = await reorder([c.id, a.id, b.id]).expect(200);
    expect(order.body.data).toMatchObject([{ id: c.id }, { id: a.id }, { id: b.id }]);
    await api.delete(path + "/" + c.id).set("Authorization", draft.auth).expect(200);
    await api.get(new URL(c.url).pathname).expect(404);
    const publish = () => api.post(draft.path + "/publish").set("Authorization", draft.auth).expect(200);
    const published = await publish();
    expect(published.body.data.publishedAt).toBeTruthy();
    expect((await publish()).body.data.publishedAt).toBe(published.body.data.publishedAt);
    expect(published.body.data.slug).toBe("happy-birthday-anu");
    const publicUrl = publicBase + published.body.data.slug;
    const { body } = await api.get(publicUrl).expect(200);
    expect(body.data).toMatchObject({ status: "PUBLISHED", media: [{ id: a.id, sortOrder: 0, altText: "Cake" }, { id: b.id, sortOrder: 1 }] });
    expect(JSON.stringify(body)).not.toMatch(/editToken|storageKey|R2_/);
    await api.get(draft.path).expect(401);
    await api.get(url).expect("Content-Type", "image/webp").expect(200);
    await api.delete(draft.path).set("Authorization", draft.auth).expect(200);
    await api.get(publicUrl).expect(404);
    await api.get(url).expect(404);
    await api.get(small).expect(404);
    expect(await db.celebrationMedia.count({ where: { celebrationId: draft.id } })).toBe(0);
    expect(await readdir(directory)).toEqual([]);
  });

  it("limits concurrent uploads and removes rejected objects", async () => {
    const draft = await create();
    const results = await Promise.all(Array.from({ length: 11 }, () => upload(draft)));
    expect(results.filter(r => r.status === 201)).toHaveLength(10);
    expect(results.filter(r => r.status === 409)).toHaveLength(1);
    expect(await readdir(directory)).toHaveLength(10);
    await api.delete(draft.path).set("Authorization", draft.auth).expect(200);
  });

  it("retries failed cleanup and compensates for failed uploads", async () => {
    const draft = await create();
    const write = storage.upload.bind(storage);
    vi.spyOn(storage, "upload").mockImplementationOnce(async (key, bytes) => {
      await write(key, bytes);
      throw new Error("Lost connection");
    });
    await upload(draft).expect(500);
    expect(await readdir(directory)).toEqual([]);
    await upload(draft).expect(201);
    vi.spyOn(storage, "delete").mockRejectedValueOnce(new Error("Unavailable"));
    await api.delete(draft.path).set("Authorization", draft.auth).expect(200);
    expect(await db.pendingDeletion.count()).toBe(1);
    await db.pendingDeletion.updateMany({ data: { dueAt: new Date(0) } });
    await cleanup();
    expect(await db.pendingDeletion.count()).toBe(0);
    expect(await readdir(directory)).toEqual([]);
  });
});

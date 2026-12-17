import test from "node:test";
import assert from "node:assert/strict";
import {
  birthdayContent, createSchema, updateSchema, suggestSlug, templates,
} from "@dearly/shared";
import { values, documentFor } from "../src/features/editor/model.ts";
import { resolve } from "../src/features/film/plan.ts";
import { eventTime, remaining } from "../src/features/film/clock.ts";

const birthday = templates.filter((t) => t.type === "BIRTHDAY");
const old = { recipientName: "Sárah", senderName: "Jo", message: "Join us!" };
const invitation = {
  ...old, mode: "INVITATION", eventDate: "2032-02-29", time: "18:30",
  timezone: "Asia/Kathmandu", venue: "Garden terrace",
};

test("legacy birthday content opens as a surprise without a party scene", () => {
  const record = createSchema.parse({
    type: "BIRTHDAY", templateKey: "birthday-cinematic", title: "Hello", content: old,
  });
  assert.equal(values(false, record).mode, "SURPRISE");
  assert.equal(suggestSlug(record.content), "happy-birthday-sarah");
  assert.deepEqual(resolve({ ...record, media: [] }).map(b => b.scene),
    ["gift", "birthday", "letter", "memory", "wish"]);
  assert.equal(birthdayContent.safeParse({ ...old, mode: "INVALID" }).success, false);
});

test("only invitations accept party fields and require a real date, time, zone and venue", () => {
  assert.ok(birthdayContent.safeParse(invitation).success);
  for (const [key, invalid] of Object.entries({
    eventDate: "2031-02-29", time: "25:60", timezone: "No/SuchZone", venue: "   ",
  })) {
    for (const value of [undefined, invalid]) {
      const content = { ...invitation, [key]: value };
      assert.equal(birthdayContent.safeParse(content).success, false, key);
      assert.equal(updateSchema.safeParse({ content }).success, false, key);
    }
  }
  assert.equal(birthdayContent.safeParse({ ...invitation, mode: "SURPRISE" }).success, false);
  for (const directionsUrl of ["javascript:alert(1)", "file:///tmp", "example.org"])
    assert.equal(birthdayContent.safeParse({ ...invitation, directionsUrl }).success, false);
  assert.ok(updateSchema.safeParse({ content: { ...invitation, directionsUrl: "https://example.org" } }).success);
});

test("party fields round-trip through the editor and stay out of surprise saves", () => {
  const fields = { ...values(false), ...invitation, directionsUrl: "https://example.org/map" };
  const result = documentFor(birthday[0], fields);
  assert.deepEqual(values(false, result.data), fields);
  const surprise = documentFor(birthday[0], { ...fields, mode: "SURPRISE" });
  assert.deepEqual(JSON.parse(JSON.stringify(surprise.data.content)), { ...old, mode: "SURPRISE" });
});

test("suggestions reserve space for the invitation suffix and support non-Latin names", () => {
  assert.equal(suggestSlug(invitation), "sarah-birthday-invitation");
  assert.equal(suggestSlug({ ...invitation, recipientName: "आशा" }), "birthday-invitation");
  assert.match(suggestSlug({ ...invitation, recipientName: "a".repeat(100) }), /^a{60}-birthday-invitation$/);
});

test("every birthday invitation keeps photos, continuous chapters and one event scene", () => {
  assert.equal(birthday.length, 4);
  for (const t of birthday) {
    for (const n of [0, 1, 10]) {
      const record = { type: t.type, templateKey: t.id, media: Array(n) };
      const beats = resolve({ ...record, content: invitation });
      assert.equal(beats.filter(b => b.scene === "details").length, 1);
      assert.equal(beats.filter(b => b.photo !== undefined).length, n);
      assert.equal(beats.some(b => ["letter", "note"].includes(b.scene)), false);
      assert.deepEqual([...new Set(beats.map(b => b.chapter))],
        Array.from({ length: beats.at(-1).chapter }, (_, i) => i + 1));
      assert.equal(resolve({ ...record, content: old }).some(b => b.scene === "details"), false);
    }
  }
});

test("party countdown uses the venue timezone and stops at the start time", () => {
  const when = eventTime(invitation.eventDate, invitation.time, invitation.timezone);
  assert.equal(when, Date.parse("2032-02-29T12:45:00Z"));
  assert.deepEqual(remaining(when - Date.parse("2032-02-28T12:40:00Z")), [1, 0, 5, 0]);
  assert.deepEqual(remaining(when - Date.parse("2032-02-29T12:45:00Z")), [0, 0, 0, 0]);
  assert.deepEqual(remaining(when - Date.parse("2032-03-01T12:45:00Z")), [0, 0, 0, 0]);
});

import {privatePhotos, themes} from "../src/features/film/theme.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { templates, settingsSchema } from "@dearly/shared";
import {
  documentFor,
  values,
} from "../src/features/editor/model.ts";

test("A birthday needs a message, with optional blank fields omitted from JSON", () => {
  const form = { ...values(false), recipientName: "Mia", senderName: "Ali" };
  assert.equal(documentFor(templates[0], form).success, false);
  const result = documentFor(templates[0], {
    ...form,
    message: "Happy birthday!",
  });
  assert.deepEqual(JSON.parse(JSON.stringify(result.data.content)), {
    mode: "SURPRISE",
    recipientName: "Mia",
    senderName: "Ali",
    message: "Happy birthday!",
  });
});
test("Wedding details round-trip with date, timezone and music", () => {
  const form = {
    ...values(true),
    first: "Jo",
    second: "Ty",
    weddingDate: "2028-05-21",
    time: "14:30",
    timezone: "Asia/Kathmandu",
    venue: "The Garden",
    directionsUrl: "https://example.org/map",
    message: "Please join us",
    music: true,
    theme: "garden",
  };
  const result = documentFor(templates[1], form);
  assert.deepEqual(values(true, result.data), form);
  assert.equal(
    documentFor(templates[1], { ...form, timezone: "invalid" }).success,
    false,
  );
});
test("Existing settings default to silent and all presets pass shared validation", () => {
  assert.equal(settingsSchema.parse({ theme: "rose" }).music, false);
  for (const theme of Object.keys(themes))
    assert.equal(settingsSchema.parse({ theme }).theme, theme);
});
test("Private preview rewrites photo links in the original order", () => {
  const list = privatePhotos({
    id: "draft",
    media: [{ id: "b" }, { id: "a" }],
  });
  assert.deepEqual(
    list.map((x) => x.url),
    ["/api/editor/draft/media/b", "/api/editor/draft/media/a"],
  );
});

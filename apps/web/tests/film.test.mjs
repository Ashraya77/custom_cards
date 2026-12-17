import test from "node:test";
import assert from "node:assert/strict";
import { resolve, writtenDate } from "../src/features/film/plan.ts";
import { eventTime, remaining } from "../src/features/film/clock.ts";
import { FilmMedia } from "../src/features/film/media.ts";

test("Birthdays keep five chapters regardless of gallery length", () => {
  for (const length of [0, 1, 2, 10]) {
    const script = resolve({
      templateKey: "birthday-cinematic",
      type: "BIRTHDAY",
      media: Array.from({ length }),
    });
    assert.deepEqual(
      [...new Set(script.map((s) => s.chapter))],
      [1, 2, 3, 4, 5],
    );
    assert.deepEqual(
      script.filter((s) => s.photo !== undefined).map((s) => s.photo),
      Array.from({ length }, (_, i) => i),
    );
    assert.equal(script.at(-1).scene, "wish");
  }
});
test("Wedding details are accessible with or without a gallery", () => {
  const record = {
    templateKey: "wedding-elegance",
    type: "WEDDING",
    media: [],
  };
  assert.deepEqual(
    resolve(record).map((s) => s.scene),
    ["seal", "couple", "invitation", "details"],
  );
  assert.equal(resolve({ ...record, media: [{}, {}] }).at(-1).scene, "details");
  assert.deepEqual(resolve({ ...record, type: "BIRTHDAY" }), []);
});
test("Event times follow local offsets and daylight saving time", () => {
  assert.equal(
    eventTime("2030-05-24", "14:15", "Asia/Kathmandu"),
    Date.parse("2030-05-24T08:30:00Z"),
  );
  assert.equal(
    eventTime("2030-07-04", "12:00", "America/New_York"),
    Date.parse("2030-07-04T16:00:00Z"),
  );
  assert.equal(
    eventTime("2030-01-04", "12:00", "America/New_York"),
    Date.parse("2030-01-04T17:00:00Z"),
  );
  assert.equal(writtenDate("2030-01-04"), "4 January 2030");
  assert.deepEqual(remaining(-99999), [0, 0, 0, 0]);
  assert.deepEqual(remaining(90061000), [1, 1, 1, 1]);
});
test("Image buffer reuses the next frame and releases skipped frames", () => {
  let created = 0,
    released = 0;
  globalThis.Image = class {
    constructor() {
      created++;
    }
    removeAttribute() {
      released++;
    }
  };
  try {
    const buffer = new FilmMedia();
    buffer.prepare("one");
    assert.equal(buffer.take("one").src, "one");
    assert.equal(created, 1);
    buffer.prepare("two");
    buffer.prepare("three");
    buffer.clear();
    assert.equal(released, 2);
  } finally {
    delete globalThis.Image;
  }
});
test("Each collection script uses zero through ten ordered photos with continuous chapters", () => {
  for (const templateKey of [
    "birthday-memory-book",
    "birthday-film",
    "birthday-bash",
    "wedding-sacred",
    "wedding-bloom",
    "wedding-editorial",
  ]) {
    for (let n = 0; n <= 10; n++) {
      const type = templateKey.startsWith("birthday") ? "BIRTHDAY" : "WEDDING";
      const beats = resolve({ templateKey, type, media: Array(n) });
      assert.equal(beats[0].scene, "cover");
      assert.equal(beats.at(-1).scene, "finale");
      assert.deepEqual(
        beats.filter((b) => b.photo !== undefined).map((b) => b.photo),
        Array.from({ length: n }, (_, i) => i),
      );
      assert.deepEqual(
        [...new Set(beats.map((b) => b.chapter))],
        Array.from({ length: beats.at(-1).chapter }, (_, i) => i + 1),
      );
      assert.equal(
        beats.some((b) => b.scene === "details"),
        type === "WEDDING",
      );
    }
  }
});

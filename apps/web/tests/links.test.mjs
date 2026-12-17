import { test } from "node:test";
import assert from "node:assert/strict";
import {
  celebrationUrl, normalizeSlug, numberedSlug, slugInputSchema, slugSchema, suggestSlug,
} from "@dearly/shared";

test("normalizes accents, punctuation, whitespace and Unicode forms", () => {
  assert.equal(normalizeSlug(" - Élodie’s   fête!! -- ２５- "), "elodies-fete-25");
  assert.equal(normalizeSlug("Straße, Søren & Łukasz"), "strasse-soren-lukasz");
  assert.equal(normalizeSlug(" --Our_Special---Day "), "our-special-day");
});
test("validates the canonical format, boundaries and reserved routes", () => {
  for (const slug of ["abc", "a-2", "a".repeat(80), "our-special-day"])
    assert.equal(slugSchema.parse(slug), slug);
  for (const invalid of ["", "ab", "a".repeat(81), "a--b", "-abc", "abc-", "A_B", "a/b", "éèà"])
    assert.equal(slugSchema.safeParse(invalid).success, false);
  for (const reserved of ["API", "templates", "create", "preview", "Privacy", "manage", "_next",
    "covers", "birthday-bash.jpg", "share.png", "birthday.webp", "icon.svg", "favicon.ico", "sitemap.xml"])
    assert.equal(slugInputSchema.safeParse(reserved).success, false);
});
test("suggestions use names, fit long names and fall back for non-Latin names", () => {
  assert.equal(suggestSlug({recipientName:"Sárah"}), "happy-birthday-sarah");
  assert.equal(suggestSlug({coupleNames:["Ram", "Sita"]}), "ram-and-sita-wedding");
  assert.equal(suggestSlug({recipientName:"आशा"}), "happy-birthday");
  assert.equal(suggestSlug({coupleNames:["राम", "सीता"]}), "our-wedding");
  const long = suggestSlug({coupleNames:["a".repeat(100), "b".repeat(100)]});
  assert.match(slugSchema.parse(long), /^a+-and-b+-wedding$/);
  assert.ok(slugSchema.parse(numberedSlug(long, 2)).endsWith("-2"));
});
test("public links use the configured origin and preserve legacy identifiers", () => {
  const origin = "https://cards.example";
  assert.equal(celebrationUrl(origin, "our-day"), origin + "/our-day");
  const legacy = "ABC_def-0123456789ABCDEF";
  assert.equal(celebrationUrl(origin, legacy), origin + "/c/" + legacy);
});

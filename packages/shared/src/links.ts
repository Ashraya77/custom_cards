import { z } from "./zod.js";

const reserved = new Set([
  // App routes, API and deployment paths.
  "api", "c", "create", "manage", "preview", "privacy", "templates",
  "editor", "health", "media", "public", "celebrations", "admin",
  "next", "static", "assets", "uploads", "storage", "well-known",
  "recover", "recovery", "design", "links", "availability", "v1", "notfound", "error", "images", "fonts",
  // Public files, their stems and normalized filenames.
  "covers", "birthday", "wedding", "share", "icon", "favicon", "robots",
  "sitemap", "manifest", "birthday-webp", "wedding-webp", "share-png",
  "icon-svg", "favicon-ico", "robots-txt", "sitemap-xml", "manifest-json",
  "birthday-cinematic", "birthday-memory-book", "birthday-bash", "birthday-film",
  "wedding-elegance", "wedding-sacred", "wedding-bloom", "wedding-editorial",
  "manifest-webmanifest", "apple-touch-icon", "not-found", "404", "500",
]);

export const slugMax = 80;
export const slugSchema = z.string()
  .min(3, "Use at least 3 characters, with letters or numbers.")
  .max(slugMax, "Keep your link to 80 characters or fewer.")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use letters, numbers and single hyphens.")
  .refine((slug) => !reserved.has(slug) && !reserved.has(slug.replace(/-jpg$/, "")), "Dearly uses this address. Choose another one.");

// Only for looking up already published links from before personalized URLs.
export const legacySlugSchema = z.string().regex(/^[a-zA-Z0-9_-]{24}$/);
export const lookupSlugSchema = z.union([slugSchema, legacySlugSchema]);

export function normalizeSlug(input: string) {
  return input.normalize("NFKD").toLowerCase()
    .replace(/\p{M}/gu, "")
    .replace(/['’]/g, "")
    .replace(/ß/g, "ss").replace(/æ/g, "ae").replace(/œ/g, "oe")
    .replace(/ø/g, "o").replace(/ł/g, "l")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export const slugInputSchema = z.string().transform(normalizeSlug).pipe(slugSchema);
export const publishSchema = z.strictObject({ slug: slugInputSchema.optional() });
export const availabilitySchema = z.strictObject({ slug: slugInputSchema });
export type Availability = { available: boolean; alternative?: string };

function shorten(value: string, length: number) {
  return value.slice(0, length).replace(/-+$/, "");
}

export function suggestSlug(content: { recipientName: string; mode?: "SURPRISE" | "INVITATION" } | { coupleNames: [string, string] }) {
  if ("recipientName" in content) {
    const name = normalizeSlug(content.recipientName);
    if (content.mode === "INVITATION") {
      const suffix = "-birthday-invitation";
      return name ? shorten(name, slugMax - suffix.length) + suffix : "birthday-invitation";
    }
    return name ? shorten("happy-birthday-" + name, slugMax) : "happy-birthday";
  }
  const [first, second] = content.coupleNames.map(normalizeSlug);
  if (!first || !second) return "our-wedding";
  const room = slugMax - "-and--wedding".length;
  return shorten(first, Math.ceil(room / 2)) + "-and-" +
    shorten(second, Math.floor(room / 2)) + "-wedding";
}

export function numberedSlug(slug: string, number: number) {
  const suffix = "-" + number;
  return shorten(slug, slugMax - suffix.length) + suffix;
}

export function celebrationPath(slug: string) {
  return slugSchema.safeParse(slug).success
    ? "/" + slug
    : "/c/" + legacySlugSchema.parse(slug);
}

export function celebrationUrl(origin: string, slug: string) {
  return new URL(celebrationPath(slug), origin).href;
}

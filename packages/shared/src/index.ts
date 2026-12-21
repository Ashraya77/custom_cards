import { z } from "./zod.js";

const text = (max: number) => z.string().trim().min(1).max(max);
export const idSchema = z.uuid().transform((id) => id.toLowerCase());
export * from "./links.js";
export const tokenSchema = z.string().regex(/^[a-zA-Z0-9_-]{43}$/);
const eventFields = {
  time: z.iso.time({ precision: -1 }),
  timezone: text(100).refine((timeZone) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone });
      return true;
    } catch {
      return false;
    }
  }, "Invalid timezone"),
  venue: text(300),
  directionsUrl: z.url({ protocol: /^https?$/ }).max(2048).optional(),
};
export const birthdayFields = {
  recipientName: text(100),
  senderName: text(100),
  message: text(4000),
  date: z.iso.date().optional(),
  closingMessage: text(500).optional(),
};
export const birthdayContent = z.discriminatedUnion("mode", [
  // Previously saved birthday wishes have no mode.
  z.strictObject({ ...birthdayFields, mode: z.literal("SURPRISE").optional() }),
  z.strictObject({
    ...birthdayFields,
    mode: z.literal("INVITATION"),
    eventDate: z.iso.date(),
    ...eventFields,
  }),
]);

export const weddingContent = z.strictObject({
  coupleNames: z.tuple([text(100), text(100)]),
  weddingDate: z.iso.date(),
  ...eventFields,
  invitationMessage: text(4000),
  story: text(1500).optional(),
});

const original = [
  "ivory",
  "rose",
  "midnight",
  "golden",
  "garden",
  "royal",
] as const;
const themes = [
  ...original,
  "honey",
  "fern",
  "amber",
  "noir",
  "pop",
  "soda",
  "vermilion",
  "maroon",
  "sage",
  "peony",
  "chalk",
  "champagne",
] as const;
const playbackSpeeds = ["slow", "normal", "fast"] as const;
const preferences = z.strictObject({
  theme: z.enum(themes),
  playbackSpeed: z.enum(playbackSpeeds),
  autoplay: z.boolean(),
  music: z.boolean(),
  ornaments: z.boolean().optional(),
});
export const settingsSchema = z.strictObject({
  theme: preferences.shape.theme.default("ivory"),
  playbackSpeed: preferences.shape.playbackSpeed.default("normal"),
  autoplay: preferences.shape.autoplay.default(false),
  music: preferences.shape.music.default(false),
  ornaments: preferences.shape.ornaments,
});
const playback = { playbackSpeeds, music: true, autoplay: true } as const;
const customization = { themes: original, ...playback };
export const templates = [
  {
    id: "birthday-cinematic",
    name: "A Birthday to Remember",
    type: "BIRTHDAY",
    style: "Emotional, cinematic, photographic.",
    customization: { ...customization, themes: ["rose", "midnight", "golden", "ivory", "garden", "royal"] },
  },
  {
    id: "wedding-elegance",
    name: "Forever Begins",
    type: "WEDDING",
    style: "Elegant, romantic, editorial.",
    customization,
  },
  {
    id: "birthday-memory-book",
    name: "The Memory Book",
    type: "BIRTHDAY",
    style: "Handmade · Nostalgic",
    description:
      "Turn the pages of a linen-bound album filled with sunflowers, photographs and a handwritten note.",
    customization: { themes: ["honey", "fern"], ...playback },
  },
  {
    id: "birthday-film",
    name: "A Film About You",
    type: "BIRTHDAY",
    style: "Documentary · Analog",
    description:
      "Start the projector for a personal short film, from the opening titles to the final credits.",
    customization: { themes: ["amber", "noir"], ...playback },
  },
  {
    id: "birthday-bash",
    name: "Birthday Bash",
    type: "BIRTHDAY",
    style: "Pop · Playful",
    description:
      "Pop a balloon, flip through photo stickers and make a wish over a slice of cake.",
    customization: { themes: ["pop", "soda"], ...playback },
  },
  {
    id: "wedding-sacred",
    name: "Sacred Beginnings",
    type: "WEDDING",
    style: "Ornamental · Regal",
    description:
      "Part a pair of gilded doors to reveal a celebration framed in lotus petals and intricate brasswork.",
    customization: {
      ornaments: true,
      themes: ["vermilion", "maroon"],
      ...playback,
    },
  },
  {
    id: "wedding-bloom",
    name: "In Bloom",
    type: "WEDDING",
    style: "Botanical · Romantic",
    description:
      "Lift a flower-sealed envelope to watch a garden grow around your invitation.",
    customization: { themes: ["sage", "peony"], ...playback },
  },
  {
    id: "wedding-editorial",
    name: "The Wedding Edit",
    type: "WEDDING",
    style: "Editorial · Minimal",
    description:
      "Open a special issue devoted to the two of you, told in bold type and monochrome portraits.",
    customization: { story: true, themes: ["chalk", "champagne"], ...playback },
  },
] as const;

const common = {
  title: text(160),
  settings: settingsSchema
    .extend({ theme: preferences.shape.theme.optional() })
    .prefault({}),
};
export const createSchema = z
  .discriminatedUnion("type", [
    z.strictObject({
      ...common,
      type: z.literal("BIRTHDAY"),
      templateKey: z.enum(
        templates.filter((t) => t.type === "BIRTHDAY").map((t) => t.id),
      ),
      content: birthdayContent,
    }),
    z.strictObject({
      ...common,
      type: z.literal("WEDDING"),
      templateKey: z.enum(
        templates.filter((t) => t.type === "WEDDING").map((t) => t.id),
      ),
      content: weddingContent,
    }),
  ])
  .transform((data, ctx) => {
    if (
      data.settings.ornaments !== undefined &&
      data.templateKey !== "wedding-sacred"
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Ornaments are specific to Sacred Beginnings",
        path: ["settings", "ornaments"],
      });
    }
    if (
      data.type === "WEDDING" &&
      data.content.story !== undefined &&
      data.templateKey !== "wedding-editorial"
    ) {
      ctx.addIssue({
        code: "custom",
        message: "The couple story is specific to The Wedding Edit",
        path: ["content", "story"],
      });
    }
    const choices: readonly Settings["theme"][] = templates.find(
      (t) => t.id === data.templateKey,
    )!.customization.themes;
    const theme = data.settings.theme ?? choices[0]!;
    if (!choices.includes(theme)) {
      ctx.addIssue({
        code: "custom",
        message: "Choose a palette for this template",
        path: ["settings", "theme"],
      });
      return z.NEVER;
    }
    return { ...data, settings: { ...data.settings, theme } };
  });

// Merge patches with the stored document and run createSchema again before writing.
export const updateSchema = z
  .strictObject({
    title: common.title.optional(),
    settings: preferences.partial().optional(),
    content: z.union([birthdayContent, weddingContent]).optional(),
    templateKey: text(100).optional(),
  })
  .refine((patch) => Object.keys(patch).length > 0, "Provide a change");

export const mediaLimits = {
  count: 10,
  bytes: 10 * 1024 * 1024,
  formats: { jpeg: "image/jpeg", png: "image/png", webp: "image/webp" },
} as const;
export const uploadSchema = z.strictObject({ altText: text(300).optional() });
export const reorderSchema = z.strictObject({
  mediaIds: z
    .array(idSchema)
    .max(mediaLimits.count)
    .refine((ids) => new Set(ids).size === ids.length, "Duplicate media IDs"),
});
export const healthSchema = z.object({ status: z.literal("ok") });

export type Template = (typeof templates)[number];
export type CreateCelebration = z.input<typeof createSchema>;
export type CelebrationData = z.output<typeof createSchema>;
export type CelebrationType = CelebrationData["type"];
export type BirthdayContent = z.infer<typeof birthdayContent>;
export type WeddingContent = z.infer<typeof weddingContent>;
export type Settings = z.infer<typeof settingsSchema>;
export type UpdateCelebration = z.infer<typeof updateSchema>;
export type ReorderMedia = z.infer<typeof reorderSchema>;
export type UploadFields = z.infer<typeof uploadSchema>;
export type Media = {
  id: string;
  url: string;
  mimeType: string;
  size: number;
  width: number;
  height: number;
  altText: string | null;
  sortOrder: number;
  createdAt: string;
};
export type Celebration = CelebrationData & {
  id: string;
  slug: string | null;
  status: "DRAFT" | "PUBLISHED";
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  media: Media[];
};
// The public player has no need for the creator's document identifiers.
type Playback<T> = T extends Celebration ? Omit<T, "id" | "createdAt" | "updatedAt" | "publishedAt" | "title"> : never;
export type FilmRecord = Playback<Celebration> & { id?: string };
export type CreatedCelebration = Celebration & { editToken: string };
export type Health = z.infer<typeof healthSchema>;
export type ApiError = { code: string; message: string; fields?: string[] };
export type ApiResponse<T> = { data: T } | { error: ApiError };

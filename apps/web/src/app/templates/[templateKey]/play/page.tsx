import { createSchema, type Celebration } from "@dearly/shared";
import { Presentation } from "../../../../features/film/presentation";
import { selected, Status } from "../../../../features/catalog";
export const metadata = {
  title: "Play a sample",
  robots: { index: false, follow: false },
};
export default async function Sample({
  params,
}: {
  params: Promise<{ templateKey: string }>;
}) {
  const t = await selected((await params).templateKey);
  if (!t) return <Status failed />;
  const wedding = t.type === "WEDDING";
  const sample = createSchema.parse({
    type: t.type,
    templateKey: t.id,
    title: t.name,
    settings: {
      music: true,
      theme: t.id === "birthday-cinematic" ? "rose" : t.customization.themes[0],
    },
    content: wedding
      ? {
          coupleNames: ["Mira", "Aarav"],
          weddingDate: "2030-11-23",
          time: "16:00",
          timezone: "Asia/Kathmandu",
          venue: "Garden of Dreams, Kathmandu",
          story:
            "story" in t.customization
              ? "It began with a shared umbrella and a very long walk home."
              : undefined,
          invitationMessage:
            "Come celebrate the next chapter with us. We saved you a seat.",
        }
      : {
          recipientName: "Mia",
          senderName: "Ari",
          date: "2026-12-18",
          message:
            "I still remember us dancing in the kitchen at midnight. I hope this year gives us a hundred more nights like that.\n\nHappy birthday, my friend.",
          closingMessage: "To all the birthdays still to come,",
        },
  });
  const createdAt = "2026-12-01T00:00:00.000Z";
  const record: Celebration = {
    ...sample,
    id: "sample",
    slug: "sample",
    status: "DRAFT",
    createdAt,
    updatedAt: createdAt,
    publishedAt: null,
    media: [
      {
        id: "portrait",
        sortOrder: 0,
        width: 768,
        height: 1024,
        mimeType: "image/webp",
        size: 0,
        url: wedding ? "/wedding.webp" : "/birthday.webp",
        altText: wedding ? "A couple on their wedding day" : "Birthday candles",
        createdAt,
      },
    ],
  };
  return <Presentation record={record} demo />;
}

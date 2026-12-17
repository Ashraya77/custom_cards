import { api, APIError } from "../../../lib/api";
import { Presentation } from "../../../features/film/presentation";
import { slugSchema } from "@dearly/shared";
import { notFound } from "next/navigation";
import { Retry } from "../../../components/controls";
const image = process.env.WEB_ORIGIN + "/share.png";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const slug = slugSchema.safeParse((await params).slug);
  return {
    alternates: slug.success
      ? { canonical: process.env.WEB_ORIGIN + "/c/" + slug.data }
      : undefined,
    twitter: {
      card: "summary_large_image",
      title: "A celebration for you · Dearly",
      description: "Open your personal celebration.",
      images: [image],
    },
    title: "A celebration for you",
    description:
      "Someone made something special for you. Open your celebration on Dearly.",
    openGraph: {
      title: "A celebration for you · Dearly",
      description: "Open a personal celebration on Dearly.",
      type: "website",
      images: [{ url: image, width: 1200, height: 630, alt: "Dearly" }],
    },
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}
export default async function Public({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const slug = slugSchema.safeParse((await params).slug);
  if (!slug.success) notFound();
  const record = await api.published(slug.data).catch((e: unknown) => {
    if (e instanceof APIError && e.status === 404) notFound();
    return null;
  });
  return record ? (
    <Presentation record={record} />
  ) : (
    <div className="film-notice">
      <h1>Let’s try again</h1>
      <p>Check your connection to open this celebration.</p>
      <Retry />
    </div>
  );
}

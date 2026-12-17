import { Suspense } from "react";
import Loading from "./recipient-loading";
import { api, APIError } from "../lib/api";
import { Presentation } from "./film/presentation";
import { celebrationPath, celebrationUrl, lookupSlugSchema, slugSchema } from "@dearly/shared";
import { notFound, permanentRedirect } from "next/navigation";
import { Retry } from "../components/controls";
const image = process.env.WEB_ORIGIN + "/share.png";
export async function recipientMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const slug = lookupSlugSchema.safeParse((await params).slug);
  const canonical = slug.success ? celebrationUrl(process.env.WEB_ORIGIN!, slug.data) : undefined;
  return {
    alternates: { canonical },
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
      url: canonical,
      title: "A celebration for you · Dearly",
      description: "Open a personal celebration on Dearly.",
      type: "website",
      images: [{ url: image, width: 1200, height: 630, alt: "Dearly" }],
    },
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}
export async function recipientPage(value: string, legacy = false) {
  const slug = (legacy ? lookupSlugSchema : slugSchema).safeParse(value);
  if (!slug.success) notFound();
  const record = await api.published(slug.data).catch((e: unknown) => {
    if (e instanceof APIError && e.status === 404) notFound();
    return null;
  });
  if (record && legacy && slugSchema.safeParse(slug.data).success)
    permanentRedirect(celebrationPath(slug.data));
  return record ? (
    <Suspense fallback={<Loading />}>
      <Presentation record={record} />
    </Suspense>
  ) : (
    <div className="film-notice">
      <h1>Let’s try again</h1>
      <p>Check your connection to open this celebration.</p>
      <Retry />
    </div>
  );
}

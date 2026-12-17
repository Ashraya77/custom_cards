import { Private } from "../../../features/editor/private";
import { idSchema } from "@dearly/shared";
import { notFound } from "next/navigation";
export const metadata = { robots: { index: false, follow: false } };
export default async function Preview({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const id = idSchema.safeParse((await params).id);
  if (!id.success) notFound();
  return <Private key={id.data} id={id.data} />;
}

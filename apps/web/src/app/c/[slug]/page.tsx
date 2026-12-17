import { recipientMetadata, recipientPage } from "../../../features/recipient";

export const generateMetadata = recipientMetadata;

export default async function Public({ params }: PageProps<"/c/[slug]">) {
  return recipientPage((await params).slug, true);
}

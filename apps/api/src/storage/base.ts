import { idSchema } from "@dearly/shared";
import { env } from "../config/env.js";

export function checkedKey(key: string) {
  if (!/^[a-f0-9]{48}\.webp$/.test(key)) throw new Error("Invalid object key");
  return key;
}

export class MediaDelivery {
  url(mediaId: string) {
    return `${env.API_ORIGIN}/api/v1/media/${idSchema.parse(mediaId)}`;
  }
}

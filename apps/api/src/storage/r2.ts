import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import type { env } from "../config/env.js";
import { checkedKey, MediaDelivery } from "./base.js";
import type { Storage } from "./index.js";

export class R2Storage extends MediaDelivery implements Storage {
  private readonly client: S3Client;
  private readonly bucket: string;
  constructor(config: Extract<typeof env, { STORAGE_DRIVER: "r2" }>) {
    super();
    this.bucket = config.R2_BUCKET;
    this.client = new S3Client({
      region: "auto",
      endpoint: `https://${config.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: config.R2_ACCESS_KEY_ID,
        secretAccessKey: config.R2_SECRET_ACCESS_KEY,
      },
      requestChecksumCalculation: "WHEN_REQUIRED",
    });
  }
  async upload(key: string, data: Buffer) {
    await this.client.send(new PutObjectCommand({
      Bucket: this.bucket, Key: checkedKey(key), Body: data, ContentType: "image/webp",
    }));
  }
  async delete(key: string) {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: checkedKey(key) }));
  }
  async read(key: string) {
    const { Body } = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: checkedKey(key) }));
    if (!Body) throw new Error("Empty storage response");
    return Buffer.from(await Body.transformToByteArray());
  }
}

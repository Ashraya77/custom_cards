import { createServer } from "node:http";
import { type AddressInfo } from "node:net";
import { once } from "node:events";
import { expect, it, vi } from "vitest";
import { R2Storage } from "../src/storage/r2.js";
import { env } from "../src/config/env.js";

// Keep S3 serialization, signing and response handling real. Redirect the SDK
// to a loopback test double before issuing any request.
const target = vi.hoisted(() => ({ url: "" }));
vi.mock("@aws-sdk/client-s3", async (importOriginal) => {
  const sdk = await importOriginal<typeof import("@aws-sdk/client-s3")>();
  return {
    ...sdk,
    S3Client: class extends sdk.S3Client {
      constructor(config: import("@aws-sdk/client-s3").S3ClientConfig) {
        expect(config.endpoint).toBe(`https://${"a".repeat(32)}.r2.cloudflarestorage.com`);
        expect(config.region).toBe("auto");
        super({ ...config, endpoint: target.url, forcePathStyle: true, maxAttempts: 1 });
      }
    },
  };
});

it("uploads, reads and deletes private R2 objects through signed S3 requests", async () => {
  const calls: string[] = [];
  let bytes = Buffer.alloc(0);
  const server = createServer(async (req, res) => {
    if (!req.headers.authorization?.startsWith("AWS4-HMAC-SHA256 ")) {
      res.writeHead(403).end();
      return;
    }
    calls.push(req.method + " " + req.url?.split("?")[0]);
    if (req.method === "PUT") {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      bytes = Buffer.concat(chunks);
    }
    res.end(req.method === "GET" ? bytes : undefined);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    target.url = "http://127.0.0.1:" + (server.address() as AddressInfo).port;
    const store = new R2Storage({
      ...env, STORAGE_DRIVER: "r2", R2_BUCKET: "test-bucket",
      R2_ACCOUNT_ID: "a".repeat(32), R2_ACCESS_KEY_ID: "test", R2_SECRET_ACCESS_KEY: "test",
    });
    const key = "b".repeat(48) + ".webp";
    const photo = Buffer.from("sample");
    await store.upload(key, photo);
    expect(await store.read(key)).toEqual(photo);
    await store.delete(key);
    expect(calls).toEqual(["PUT", "GET", "DELETE"].map(method => method + " /test-bucket/" + key));
    const id = "987b96a0-de5e-4012-8f21-30b6eab8aa8c";
    expect(store.url(id)).toBe(env.API_ORIGIN + "/api/v1/media/" + id);
  } finally {
    server.close();
    server.closeAllConnections();
  }
});

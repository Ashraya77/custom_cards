import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { checkedKey, MediaDelivery } from "./base.js";
import type { Storage } from "./index.js";

export class LocalStorage extends MediaDelivery implements Storage {
  constructor(private readonly directory: string) { super(); }

  async upload(key: string, data: Buffer) {
    await mkdir(this.directory, { recursive: true, mode: 0o700 });
    await writeFile(join(this.directory, checkedKey(key)), data, { flag: "wx", mode: 0o600 });
  }
  async delete(key: string) {
    await rm(join(this.directory, checkedKey(key)), { force: true });
  }
  read(key: string) {
    return readFile(join(this.directory, checkedKey(key)));
  }
}

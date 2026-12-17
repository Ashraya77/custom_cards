import { env } from "../config/env.js";
import { LocalStorage } from "./local.js";
import { R2Storage } from "./r2.js";

export interface Storage {
  upload(key: string, data: Buffer): Promise<void>;
  delete(key: string): Promise<void>;
  read(key: string): Promise<Buffer>;
  url(mediaId: string): string;
}

export const storage: Storage = env.STORAGE_DRIVER === "local"
  ? new LocalStorage(env.LOCAL_STORAGE_DIR)
  : new R2Storage(env);

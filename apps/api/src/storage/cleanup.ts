import { db } from "../lib/db.js";
import { log } from "../lib/log.js";
import { storage } from "./index.js";

// Claim each row before touching storage. If an upload transaction is committing,
// this waits on its DELETE and skips the now-owned object when the commit succeeds.
export async function cleanup(keys?: string[]) {
  try {
    const now = new Date();
    const filter = keys ? { storageKey: { in: keys } } : { dueAt: { lte: now } };
    const pending = await db.pendingDeletion.findMany({
      where: filter, orderBy: { dueAt: "asc" }, take: 50,
    });
    for (const { storageKey } of pending) {
      const claimed = await db.pendingDeletion.updateMany({
        where: { AND: [filter, { storageKey }] },
        data: { dueAt: new Date(Date.now() + 60_000) },
      });
      if (!claimed.count) continue;
      try {
        await storage.delete(storageKey);
        await db.pendingDeletion.deleteMany({ where: { storageKey } });
      } catch {
        log.warn("Object deletion deferred");
      }
    }
  } catch {
    log.warn("Cleanup will retry later");
  }
}

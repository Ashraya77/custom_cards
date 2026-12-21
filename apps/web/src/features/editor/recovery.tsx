"use client";

import { useRef, useState } from "react";
import type { Celebration } from "@dearly/shared";
import { editor, reason } from "./model";

export function AccessCode({ id }: { id: string }) {
  const [code, show] = useState("");
  const [message, notify] = useState("");
  const [busy, wait] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  async function issue(revoke: boolean) {
    if (busy) return;
    wait(true);
    show("");
    notify("");
    try {
      const result = await editor<{ code: string } | null>(
        "/" + id + "/recovery", revoke ? "DELETE" : "POST",
      );
      if (result) show(result.code);
      else notify("The recovery code has been revoked.");
    } catch (error) {
      notify(reason(error));
    } finally {
      wait(false);
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      notify("Private code copied. Keep it somewhere safe.");
    } catch {
      field.current?.select();
      notify("Use your device’s Copy command.");
    }
  }
  return (
    <details className="access-code" onToggle={e => {
      if (!e.currentTarget.open) { show(""); notify(""); }
    }}>
      <summary>Save a private recovery code</summary>
      <p>Keep this code in a password manager. Anyone with it can move editing access to another device. Never share it with guests.</p>
      <p>Each code works once for one year. Creating a new one cancels the old one. Copy it before closing this panel.</p>
      {code && (
        <div>
          <input ref={field} readOnly aria-label="Private recovery code"
            autoComplete="off" onFocus={e => e.target.select()} value={code} />
          <button type="button" onClick={copy}>Copy private code</button>
        </div>
      )}
      <div>
        <button type="button" onClick={() => issue(false)} disabled={busy}>Generate new code</button>
        <button type="button" onClick={() => issue(true)} disabled={busy}>Revoke code</button>
      </div>
      <span role="status">{message}</span>
    </details>
  );
}

export function Recover() {
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  return (
    <details className="access-code" id="recover">
      <summary>Recover editing access</summary>
      <form autoComplete="off" onSubmit={async e => {
        e.preventDefault();
        if (busy) return;
        const field = e.currentTarget.elements.namedItem("code") as HTMLInputElement;
        const code = field.value.trim();
        field.value = "";
        wait(true);
        fail("");
        try {
          const record = await editor<Celebration>("/recover", "POST", { code });
          sessionStorage.removeItem("dearly:" + record.id);
          // Keep a recovered draft separate from any unfinished work on this device.
          const prefix = record.status === "PUBLISHED" ? "published:" : "recovered:";
          localStorage.setItem(prefix + record.id, record.templateKey);
          location.replace("/create/" + record.type.toLowerCase() +
            "?template=" + record.templateKey + "&id=" + record.id);
        } catch (e) {
          fail(reason(e));
          wait(false);
        }
      }}>
        <p>This moves editing access to this browser and signs out the previous one. Save a new code after recovery.</p>
        <label>Private recovery code
          <input type="password" name="code" required autoComplete="off" maxLength={64} />
        </label>
        <button className="btn" disabled={busy}>{busy ? "Checking…" : "Recover celebration"}</button>
        {error && <p role="alert">{error}</p>}
      </form>
    </details>
  );
}

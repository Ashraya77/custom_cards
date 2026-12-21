"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import type { Celebration } from "@dearly/shared";
import { Presentation } from "../film/presentation";
import { editor, reason } from "./model";
export function Private({ id }: { id: string }) {
  const [record, set] = useState<Celebration>();
  const [error, fail] = useState("");
  useEffect(() => {
    let active = true;
    editor<Celebration>("/" + id)
      .then((c) => {
        if (active) set(c);
      })
      .catch((e) => {
        if (active) fail(reason(e));
      });
    return () => {
      active = false;
    };
  }, [id]);
  if (record) return <Presentation record={record} draft />;
  return (
    <div className="film-notice">
      {error ? (
        <>
          <p role="alert">{error}</p>
          <button onClick={() => location.reload()}>Retry</button>
          <Link href="/manage">Recover editing access</Link>
          <Link href="/templates">Choose a template</Link>
        </>
      ) : (
        "Opening your preview…"
      )}
    </div>
  );
}

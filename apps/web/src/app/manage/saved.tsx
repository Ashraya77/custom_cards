"use client";
import { useEffect, useState } from "react";
import { celebrationUrl, type Celebration } from "@dearly/shared";
import { AccessCode } from "../../features/editor/recovery";
import { editor } from "../../features/editor/model";
import Link from "next/link";
export default function Saved() {
  const [items, set] = useState<(Celebration | null)[]>();
  useEffect(() => {
    const ids = Object.keys(localStorage)
      .filter((k) => k.startsWith("published:") || k.startsWith("recovered:"))
      .map((k) => k.slice(k.indexOf(":") + 1));
    Promise.all(
      ids.map((id) => editor<Celebration>("/" + id).catch(() => null)),
    ).then(set);
  }, []);
  return (
    <>
      {!items ? (
        "Loading…"
      ) : items.length ? (
        items.map((c, i) =>
          c ? (
            <div className="saved-item" key={c.id}>
              <h2>
                {c.type === "BIRTHDAY"
                  ? c.content.recipientName
                  : c.content.coupleNames.join(" & ")}
              </h2>
              <Link
                className="link"
                href={
                  "/create/" +
                  c.type.toLowerCase() +
                  "?template=" +
                  c.templateKey +
                  "&id=" +
                  c.id
                }
              >
                {c.slug ? "Edit or delete" : "Resume draft"}
              </Link>
              {c.slug && (
                <> · <a href={celebrationUrl(process.env.WEB_ORIGIN!, c.slug)}>Open celebration</a></>
              )}
              <AccessCode id={c.id} />
            </div>
          ) : (
            <p key={i}>
              One celebration is unavailable. Check your connection or use a recovery code.
            </p>
          ),
        )
      ) : (
        <p>No saved links on this browser yet.</p>
      )}
      <Link className="btn" href="/templates">
        Create another
      </Link>
    </>
  );
}

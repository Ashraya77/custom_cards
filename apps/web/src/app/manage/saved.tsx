"use client";
import { useEffect, useState } from "react";
import { celebrationUrl, type Celebration } from "@dearly/shared";
import { editor } from "../../features/editor/model";
import Link from "next/link";
export default function Saved() {
  const [items, set] = useState<(Celebration | null)[]>();
  useEffect(() => {
    const ids = Object.keys(localStorage)
      .filter((k) => k.startsWith("published:"))
      .map((k) => k.slice(10));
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
          c?.slug ? (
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
                Edit or delete
              </Link>{" "}
              · <a href={celebrationUrl(process.env.WEB_ORIGIN!, c.slug)}>Open celebration</a>
            </div>
          ) : (
            <p key={i}>
              One celebration is unavailable. Check your connection or editing
              cookie.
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

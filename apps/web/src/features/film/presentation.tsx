"use client";
import { lazy, Suspense } from "react";
import type { FilmRecord } from "@dearly/shared";
const Birthday = lazy(() => import("./birthday"));
const Wedding = lazy(() => import("./wedding"));
const films = {
  "birthday-cinematic": Birthday,
  "wedding-elegance": Wedding,
  "birthday-memory-book": lazy(() => import("./editions/book")),
  "birthday-film": lazy(() => import("./editions/reel")),
  "birthday-bash": lazy(() => import("./editions/bash")),
  "wedding-sacred": lazy(() => import("./editions/sacred")),
  "wedding-bloom": lazy(() => import("./editions/bloom")),
  "wedding-editorial": lazy(() => import("./editions/edit")),
};
export type FilmProps = {
  record: FilmRecord;
  draft?: boolean;
  demo?: boolean;
  editorStep?: number;
};
export function Presentation(props: FilmProps) {
  const Film = films[props.record.templateKey];
  return (
    <Suspense
      fallback={
        <div className="film-notice" role="status">
          Opening your celebration…
        </div>
      }
    >
      <Film {...props} />
    </Suspense>
  );
}

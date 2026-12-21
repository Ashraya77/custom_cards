import type { FilmMedia } from "./media";
import { lazy, Suspense } from "react";
import type { FilmRecord } from "@dearly/shared";
import type { Beat } from "./plan";
const Details = lazy(() => import("./details"));
const Gallery = lazy(() => import("./gallery"));
export type Chapter = React.ComponentType<{
  record: FilmRecord;
  beat: Beat;
  act: () => void;
  wished: boolean;
}>;
export function Scene({
  ChapterView,
  record,
  beat,
  act,
  wished,
  media,
  loaded,
}: {
  ChapterView: Chapter;
  record: FilmRecord;
  beat: Beat;
  act: () => void;
  wished: boolean;
  media: FilmMedia;
  loaded: () => void;
}) {
  // Keep the opening artwork in the same hydration boundary as the player.
  // Its layout effect starts GSAP only after React owns the chapter DOM.
  if (beat.photo === undefined && beat.scene !== "details")
    return <ChapterView record={record} beat={beat} act={act} wished={wished} />;
  return (
    <Suspense fallback={<div role="status">One moment…</div>}>
      {beat.scene === "details" && record.type === "BIRTHDAY" &&
      record.content.mode === "INVITATION" ? (
        <Details content={record.content} />
      ) : beat.scene === "details" &&
      record.type === "WEDDING" &&
      record.templateKey !== "wedding-elegance" ? (
        <Details compact content={record.content} />
      ) : beat.photo !== undefined ? (
        <Gallery
          photo={record.media[beat.photo]!}
          count={record.media.length}
          number={beat.photo + 1}
          wedding={record.type === "WEDDING"}
          media={media}
          loaded={loaded}
        />
      ) : (
        <ChapterView record={record} beat={beat} act={act} wished={wished} />
      )}
    </Suspense>
  );
}

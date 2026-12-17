import type { ComponentProps, CSSProperties } from "react";
import type { Chapter } from "../scenes";
import type { FilmProps } from "../presentation";
import { Presentation, type Turn } from "../player";
import "./base.css";

export type SceneProps = ComponentProps<Chapter>;
export function edition(ChapterView: Chapter, turn: Turn) {
  return function Edition(props: FilmProps) {
    return <Presentation {...props} ChapterView={ChapterView} turn={turn} />;
  };
}

export function Names({ names }: { names: string[] }) {
  return (
    <h1 className="duet">
      {names[0]}
      <em>&amp;</em>
      {names[1]}
    </h1>
  );
}
export function Portrait({ record }: { record: FilmProps["record"] }) {
  const photo = record.media[0];
  if (!photo) return null;
  return (
    <span
      className="portrait"
      role="img"
      aria-label={photo.altText || "Cover photograph"}
      style={
        {
          "--portrait": 'url("' + photo.url + '")',
          "--small-portrait": 'url("' + photo.url + '?size=mobile")',
        } as CSSProperties
      }
    />
  );
}

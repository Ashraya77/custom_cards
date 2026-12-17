import type { Celebration } from "@dearly/shared";
import { writtenDate, type Beat } from "./plan";
import { Presentation } from "./player";
import { lazy } from "react";
import { Branch, Stationery } from "./stationery";
const Details = lazy(() => import("./details"));
function size(name: string) {
  return name.length > 34 ? "tiny-name" : name.length > 14 ? "long-name" : "";
}
function Wedding({
  record,
  beat,
  act,
}: {
  record: Celebration;
  beat: Beat;
  act: () => void;
}) {
  if (record.type !== "WEDDING") return null;
  const {
    coupleNames: [a, b],
    weddingDate,
    invitationMessage,
  } = record.content;
  switch (beat.scene) {
    case "seal":
      return (
        <>
          <Branch />
          <small className="overline">A wedding invitation</small>
          <h1>
            You’re <i>invited</i>
          </h1>
          <button
            className="open-object"
            onClick={act}
            aria-label="Break the seal"
          >
            <Stationery
              initials={Array.from(a)[0] + " & " + Array.from(b)[0]}
            />
            <span className="bloom" />
          </button>
          <div className="signed">{writtenDate(weddingDate)}</div>
        </>
      );
    case "couple":
      return (
        <>
          <Branch />
          <small>We’re getting married</small>
          <h1 className={"couple " + size(a.length > b.length ? a : b)}>
            <span className="name-line">{a}</span>
            <i className="name-line">&amp;</i>
            <span className="name-line">{b}</span>
          </h1>
          <div className="date-line">{writtenDate(weddingDate)}</div>
          <Branch />
        </>
      );
    case "invitation":
      return (
        <article className="keepsake">
          <Branch />
          <small>Our invitation</small>
          <p className="script-text">{invitationMessage}</p>
          <div className="signed">
            <i>
              {a} &amp; {b}
            </i>
          </div>
        </article>
      );
    case "details":
      return <Details content={record.content} />;
  }
}

export default function Film(props: { record: Celebration; draft?: boolean }) {
  return <Presentation {...props} ChapterView={Wedding} />;
}

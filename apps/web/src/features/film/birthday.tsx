import type { Celebration } from "@dearly/shared";
import { writtenDate, type Beat } from "./plan";
import { Presentation } from "./player";
import { Cake, Gift } from "./artwork";
function Burst() {
  return (
    <div aria-hidden="true" className="burst">
      {Array.from({ length: 22 }, (_, i) => (
        <b key={i} className="fleck" />
      ))}
    </div>
  );
}
function size(name: string) {
  return name.length > 34 ? "tiny-name" : name.length > 14 ? "long-name" : "";
}
function Birthday({
  record,
  beat,
  act,
  wished,
}: {
  record: Celebration;
  beat: Beat;
  act: () => void;
  wished: boolean;
}) {
  if (record.type !== "BIRTHDAY") return null;
  const invite = record.content.mode === "INVITATION";
  const {
    recipientName: name,
    senderName: sender,
    message,
    date,
    closingMessage,
  } = record.content;
  switch (beat.scene) {
    case "gift":
      return (
        <>
          <small className="overline">{invite ? "You’re invited to celebrate" : "A little something for"}</small>
          <h1 className={"personal-name " + size(name)}>{name}</h1>
          <button
            className="open-object"
            onClick={act}
            aria-label="Unwrap your gift"
          >
            <Gift />
            <span className="bloom" />
          </button>
          <div className="signed">
            {invite ? "From" : "With love,"} <i>{sender}</i>
          </div>
        </>
      );
    case "birthday":
      return (
        <>
          <Burst />
          {date && <small>{writtenDate(date)}</small>}
          <h1 className="headline">
            {invite ? "Birthday" : "Happy"}
            <br />
            <i>{invite ? "Party" : "Birthday"}</i>
          </h1>
          <h2 className={"personal-name " + size(name)}>{name}</h2>
        </>
      );
    case "letter":
      return (
        <article className="keepsake">
          <h1 className={size(name)}>Dear {name},</h1>
          <p className="script-text">{message}</p>
          <div className="signed">
            With love,
            <br />
            <i>{sender}</i>
          </div>
        </article>
      );
    case "memory":
      return (
        <>
          <div className="constellation" aria-hidden="true">
            ✧
          </div>
          <small>Take a moment</small>
          <h1>
            Think of a day
            <br />
            <i>you’d live twice.</i>
          </h1>
          <div className="signed">Hold on to that feeling.</div>
        </>
      );
    case "wish":
      return wished ? (
        <>
          <Burst />
          <small>A wish for you</small>
          <h1 className="headline closing">
            {closingMessage || (invite ? "See you there!" : "May it come true.")}
          </h1>
          <div className="personal-name signed">
            {invite ? "From" : "With love,"} <i>{sender}</i>
          </div>
        </>
      ) : (
        <>
          <h1>
            Make a <i>wish</i>
          </h1>
          <button
            onClick={act}
            className="open-object"
            aria-label="Blow out your candle"
          >
            <Cake />
          </button>
          <div className="signed">Close your eyes for a moment.</div>
        </>
      );
  }
}

export default function Film(props: { record: Celebration; draft?: boolean }) {
  return <Presentation {...props} ChapterView={Birthday} />;
}

import { useEffect, useMemo, useState } from "react";
import type { BirthdayContent, WeddingContent } from "@dearly/shared";
import { eventTime, remaining } from "./clock";
import { writtenDate } from "./plan";

export default function Details({
  content: c,
  compact,
}: {
  content: WeddingContent | Extract<BirthdayContent, { mode: "INVITATION" }>;
  compact?: boolean;
}) {
  const birthday = "eventDate" in c;
  const date = birthday ? c.eventDate : c.weddingDate;
  const at = useMemo(
    () => date && c.time ? eventTime(date, c.time, c.timezone) : 0,
    [date, c.time, c.timezone],
  );
  const [now, tick] = useState<number>();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function update() {
      clearTimeout(timer);
      if (document.hidden || !at) return;
      const n = Date.now();
      tick(n);
      if (n < at) timer = setTimeout(update, 1000 - (n % 1000));
    }
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [at]);
  const past = at !== 0 && now !== undefined && now >= at;
  return (
    <div className={"keepsake event-card" + (birthday ? " party-card" : "")}>
      {birthday ? (
        <>
          <small>Birthday invitation</small>
          <h1>{c.recipientName}’s birthday</h1>
          <time dateTime={date}>{date ? writtenDate(date) : "Your party date"}</time>
        </>
      ) : (
        <>
          <small>{past ? "Our wedding day" : "Save the date"}</small>
          <h1>{writtenDate(date)}</h1>
        </>
      )}
      <div>
        {c.time || "Time"} · {c.timezone.replaceAll("_", " ")}
      </div>
      {at !== 0 && !past && (
        <div className="countdown" role="timer">
          {remaining(at - (now ?? at)).map((v, i) => (
            <span key={i}>
              <b>{now === undefined ? "—" : String(v).padStart(2, "0")}</b>
              {["Days", "Hours", "Min", "Sec"][i]}
            </span>
          ))}
        </div>
      )}
      <h2>{c.venue}</h2>
      {c.directionsUrl && (
        <a
          className="directions"
          target="_blank"
          rel="noreferrer"
          href={c.directionsUrl}
        >
          Get directions ↗
        </a>
      )}
      {!compact && <p className="script-text">{birthday ? c.message : c.invitationMessage}</p>}
      <i>{birthday ? "Hosted by " + c.senderName : c.coupleNames.join(" & ")}</i>
    </div>
  );
}

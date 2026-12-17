import { useEffect, useMemo, useState } from "react";
import type { WeddingContent } from "@dearly/shared";
import { eventTime, remaining } from "./clock";
import { writtenDate } from "./plan";

export default function Details({
  content: c,
  compact,
}: {
  content: WeddingContent;
  compact?: boolean;
}) {
  const at = useMemo(
    () => eventTime(c.weddingDate, c.time, c.timezone),
    [c.weddingDate, c.time, c.timezone],
  );
  const [now, tick] = useState<number>();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function update() {
      clearTimeout(timer);
      if (document.hidden) return;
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
  const past = now !== undefined && now >= at;
  return (
    <div className="keepsake event-card">
      <small>{past ? "Our wedding day" : "Save the date"}</small>
      <h1>{writtenDate(c.weddingDate)}</h1>
      <div>
        {c.time} · {c.timezone.replaceAll("_", " ")}
      </div>
      {!past && (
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
      {!compact && <p className="script-text">{c.invitationMessage}</p>}
      <i>{c.coupleNames.join(" & ")}</i>
    </div>
  );
}

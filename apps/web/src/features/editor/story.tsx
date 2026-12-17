"use client";
import { themes } from "../film/theme";
import { useState } from "react";
import { Heart } from "../../components/ui";
import { type Fields, type Picture } from "./model";
import "./story.css";

function Photo({ photo }: { photo: Picture }) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <button onClick={() => setFailed(false)}>Photo unavailable · Retry</button>
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      loading="lazy"
      decoding="async"
      src={photo.url + "?size=mobile"}
      alt={photo.altText ?? ""}
      onError={() => setFailed(true)}
    />
  );
}
export function PersonalStory({
  wedding,
  f,
  photos,
  live = false,
}: {
  wedding: boolean;
  f: Fields;
  photos: Picture[];
  live?: boolean;
}) {
  const [, background, color, paper] = themes[f.theme];
  const invite = !wedding && f.mode === "INVITATION";
  const date = wedding ? f.weddingDate : invite ? f.eventDate : f.date;
  return (
    <div className="personal" style={{ background, color }}>
      <Heart />
      <small>{wedding ? "You’re invited" : invite ? "Birthday invitation" : "Happy birthday"}</small>
      <h2>
        {wedding ? (
          <>
            {f.first || "Your name"} <i>&amp;</i> {f.second || "Your love"}
          </>
        ) : (
          f.recipientName || "Someone special"
        )}
      </h2>
      {photos[0] ? (
        <div className="frame" style={{ background: paper }}>
          <Photo photo={photos[0]} />
        </div>
      ) : (
        live && (
          <div className="frame empty-frame" style={{ background: paper }}>
            Your photo here
          </div>
        )
      )}
      {f.story && <div className="letter">{f.story}</div>}
      <div className="letter">
        {f.message || (live ? "Your words will appear here." : "")}
      </div>
      {!wedding && (
        <div className="signature">
          {f.closingMessage}
          <br />
          {f.senderName}
        </div>
      )}
      {date && (
        <div className="date">
          {new Date(date + "T00:00:00").toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </div>
      )}
      {(wedding || invite) && (
        <>
          <div>
            {f.time} {invite ? f.timezone.replaceAll("_", " ") : f.timezone}
          </div>
          <b>{f.venue}</b>
          {f.directionsUrl && !live && (
            <a
              className="back"
              target="_blank"
              rel="noopener noreferrer"
              href={f.directionsUrl}
            >
              Get directions ↗
            </a>
          )}
        </>
      )}
      {photos.slice(1).map((p) => (
        <div key={p.id} className="frame" style={{ background: paper }}>
          <Photo photo={p} />
        </div>
      ))}
    </div>
  );
}

import { gsap } from "gsap";
import { edition, type SceneProps } from "./base";
import { writtenDate } from "../plan";
import "@fontsource/caveat/latin-600.css";
import "./book.css";

function Sunflower() {
  return (
    <svg className="pressed" viewBox="0 0 200 216" aria-hidden="true">
      <path
        d="M107 210Q80 141 102 80M103 192Q140 129 161 124M98 172Q70 133 29 130"
        fill="none"
        stroke="#51623a"
        strokeWidth="3"
      />
      <path
        d="M98 173Q85 121 19 127Q50 172 98 173M102 194Q111 136 173 117Q161 168 102 194"
        fill="#647349"
      />
      <path
        d="M102 194Q126 157 166 126M98 173L31 131"
        stroke="#abb069"
        fill="none"
      />
      <g transform="translate(97 79) rotate(-13)">
        {Array.from({ length: 31 }, (_, i) => (
          <g
            key={i}
            transform={
              "rotate(" +
              i * 137.5 +
              ") scale(1 " +
              (0.79 + (i % 5) * 0.048) +
              ")"
            }
          >
            <path
              d="M0 -19Q-21 -45 -3 -78Q18 -61 10 -42L4 -20Z"
              fill={["#e7990c", "#ffd550", "#edb226", "#f8c535"][i % 4]}
              stroke="#b97312"
              strokeWidth=".8"
            />
            <path d="M1 -26Q-5 -55 -2 -69" stroke="#ba6615" fill="none" />
          </g>
        ))}
        <circle r="33" fill="#653718" stroke="#c58422" strokeWidth="4" />
        {Array.from({ length: 100 }, (_, i) => (
          <circle
            key={i}
            cx={(Math.sqrt(i) * 3 * Math.cos(i * 2.4)).toFixed(3)}
            cy={(Math.sqrt(i) * 3 * Math.sin(i * 2.4)).toFixed(3)}
            r="1.9"
            fill={i % 3 ? "#3d2114" : "#bb7c38"}
          />
        ))}
      </g>
    </svg>
  );
}
function Book({ record, beat, act }: SceneProps) {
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
    case "cover":
      return (
        <button
          className="open-object"
          aria-label="Open the scrapbook"
          onClick={act}
        >
          <span className="linen">
            <span className="bookplate">{invite ? "You’re invited" : "The Memory Book"}</span>
            <Sunflower />
            <span className="for-name">{invite ? name + "’s birthday" : "for " + name}</span>
          </span>
        </button>
      );
    case "title":
      return (
        <>
          <Sunflower />
          <small>{date ? writtenDate(date) : "A birthday keepsake"}</small>
          <h1>
            {invite ? "Let’s celebrate" : "Happy birthday,"}
            <br />
            {name}!
          </h1>
          <span className="ink-heart">♡</span>
        </>
      );
    case "note":
      return (
        <>
          <h1>Dear {name},</h1>
          <p className="script-text">{message}</p>
          <Sunflower />
        </>
      );
    case "finale":
      return (
        <>
          <Sunflower />
          <div className="dedication">{closingMessage || (invite ? "See you there," : "All my love,")}</div>
          <h1>{sender}</h1>
          <svg viewBox="0 0 200 25" width="180" aria-hidden="true">
            <path
              d="M6 20Q200 -12 194 9L72 18"
              stroke="currentColor"
              fill="none"
              strokeWidth="2"
            />
          </svg>
        </>
      );
  }
}
export default edition(Book, (root, beat) =>
  gsap
    .timeline()
    .to(
      root.querySelector(beat.scene === "cover" ? ".linen" : ".composition"),
      {
        transformOrigin: "left center",
        rotationY: -105,
        ease: "power2.inOut",
        duration: beat.scene === "cover" ? 0.83 : 0.51,
        opacity: 0.25,
      },
    ),
);

import { gsap } from "gsap";
import { edition, type SceneProps } from "./base";
import { writtenDate } from "../plan";
import "@fontsource/bowlby-one-sc/latin-400.css";
import "./bash.css";
function Balloon() {
  return (
    <svg className="balloon" viewBox="0 0 254 300" aria-hidden="true">
      <path
        d="M124 224C168 253 88 272 133 298"
        stroke="currentColor"
        strokeWidth="3"
        fill="none"
      />
      <g fill="var(--trim)" stroke="currentColor" strokeWidth="4">
        <path d="M123 214L111 233L141 233L128 211Z" />
        <path d="M127 221C45 207 -19 6 127 6C274 6 214 198 127 221Z" />
      </g>
      <path
        d="M57 78Q63 49 91 34"
        fill="none"
        stroke="#fff8c7"
        strokeWidth="13"
        strokeLinecap="round"
      />
      <g fill="currentColor" transform="rotate(-10 120 110)">
        <ellipse cx="106" cy="93" rx="8" ry="18" />
        <ellipse cx="145" cy="93" rx="8" ry="18" />
        <path
          d="M84 123Q126 191 170 123"
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
function Party({ record, act, beat }: SceneProps) {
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
          aria-label="Pop the balloon"
          onClick={act}
        >
          <span className="bash-title">
            {invite ? "You’re" : "Hey,"}
            <br />
            {invite ? "invited!" : name + "!"}
          </span>
          <Balloon />
          <span className="pop-tag">POP ME!</span>
        </button>
      );
    case "title":
      return (
        <>
          <span className="party-label">
            {invite ? "Let’s celebrate!" : date ? writtenDate(date) : "It’s your day!"}
          </span>
          <h1>
            <span>{invite ? "Birth" : "Happy"}</span>
            <span>{invite ? "Day" : "Birth"}</span>
            <span>{invite ? "Bash!" : "Day!"}</span>
          </h1>
          <span className="party-label">{name}</span>
        </>
      );
    case "note":
      return (
        <>
          <small>A note from {sender}</small>
          <p className="script-text">{message}</p>
        </>
      );
    case "cake":
      return (
        <>
          <h1>Make a wish</h1>
          <button
            className="cake-tap"
            aria-label="Blow out the candle"
            onClick={act}
          >
            <svg viewBox="0 0 320 280" aria-hidden="true">
              <g stroke="currentColor" strokeWidth="5" strokeLinejoin="round">
                <path
                  className="flame"
                  fill="#ff6523"
                  d="M160 6Q199 57 159 58Q124 53 160 6Z"
                />
                <path fill="white" d="M149 62H171V142H149Z" />
                <path d="M149 94L171 72M149 120L171 98" />
                <ellipse cx="160" cy="236" rx="155" ry="34" fill="#87d6fe" />
                <path fill="var(--trim)" d="M40 145H280V221Q160 267 40 221Z" />
                <path
                  fill="#ffe6cc"
                  d="M40 183Q160 214 280 183V201Q160 240 40 201Z"
                />
                <path
                  fill="#fff9ec"
                  d="M40 135Q41 117 147 115V130H172V115Q280 112 280 135V170Q266 192 249 169Q233 204 205 178Q180 201 157 179Q128 207 106 173Q79 197 68 163Q44 189 40 166Z"
                />
                <path d="M58 140Q152 173 264 140" fill="none" />
              </g>
            </svg>
          </button>
        </>
      );
    case "finale":
      return (
        <>
          <div className="party-rays" aria-hidden="true">
            {Array.from({ length: 18 }, (_, i) => (
              <b
                key={i}
                style={{
                  rotate: i * 20 + "deg",
                  background: i % 2 ? "var(--trim)" : "var(--tone)",
                }}
              />
            ))}
          </div>
          <h1>Yay!</h1>
          <p className="dedication">{closingMessage || (invite ? "See you there!" : "Here’s to you!")}</p>
          <span className="party-label">From {sender}</span>
        </>
      );
  }
}
export default edition(Party, (root, beat) => {
  const t = gsap.timeline();
  if (beat.scene === "cover")
    return t
      .to(root.querySelector(".balloon"), { scale: 1.2, duration: 0.2 })
      .to(root.querySelector(".balloon"), {
        scale: 1.8,
        opacity: 0,
        duration: 0.12,
      });
  if (beat.scene === "cake")
    return t
      .to(root.querySelector(".flame"), {
        scaleY: 0,
        skewX: 45,
        transformOrigin: "center bottom",
        duration: 0.26,
      })
      .to(root.querySelector(".cake-tap"), {
        scale: 0.3,
        rotation: -18,
        opacity: 0,
        duration: 0.32,
      });
  return t.to(root.querySelector(".composition"), {
    scale: 0.62,
    opacity: 0,
    rotation: 7,
    duration: 0.25,
  });
});

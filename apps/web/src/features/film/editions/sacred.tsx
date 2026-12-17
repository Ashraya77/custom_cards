import { gsap } from "gsap";
import { edition, Names, type SceneProps } from "./base";
import { writtenDate } from "../plan";
import "@fontsource/cinzel/latin-400.css";
import "./sacred.css";

function Rosette() {
  return (
    <svg
      viewBox="-120 -120 240 240"
      aria-hidden="true"
      className="rosette"
      fill="none"
      stroke="currentColor"
    >
      {[43, 51, 85, 92, 108, 112].map((r) => (
        <circle key={r} r={r} strokeWidth={r === 108 ? 2 : 1} />
      ))}
      {Array.from({ length: 24 }, (_, i) => (
        <g key={i} transform={"rotate(" + i * 15 + ")"}>
          <path d="M0 -109Q25 -84 0 -60Q-25 -84 0 -109ZM0 -95Q9 -82 0 -76Q-9 -82 0 -95Z" />
          <path
            d="M0 -50L-8 -63L0 -73L8 -63Z"
            fill="currentColor"
            opacity=".72"
          />
          <circle cy="-115" r="2" fill="currentColor" />
        </g>
      ))}
      <circle r="47" strokeDasharray="2 4" strokeWidth="3" />
    </svg>
  );
}
function Lotus() {
  return (
    <svg
      className="lotus"
      viewBox="-95 -78 190 98"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      {[-1, 1].map((side) => (
        <g key={side} transform={"scale(" + side + " 1)"}>
          <path d="M0 0Q-42 1 -47 -57Q-29 -49 -13 -30M-35 -21Q-57 -40 -84 -34Q-55 8 0 0Q-47 27 -69 1L-42 -5" />
          <path d="M-30 -36Q-26 -18 -8 -9M-63 -27L-27 -10" />
        </g>
      ))}
      <path
        d="M0 -73Q-39 -25 0 0Q39 -25 0 -73ZM0 -44Q-16 -20 0 -7Q16 -20 0 -44"
        fill="currentColor"
        fillRule="evenodd"
      />
    </svg>
  );
}
function Sacred({ record, beat, act }: SceneProps) {
  if (record.type !== "WEDDING") return null;
  const { coupleNames: names, weddingDate, invitationMessage } = record.content;
  switch (beat.scene) {
    case "cover":
      return (
        <button
          className="open-object"
          onClick={act}
          aria-label="Open the gilded doors"
        >
          <small>Wedding invitation</small>
          <span className="gates">
            {[0, 1].map((side) => (
              <span key={side} className="door">
                <span className="carving">
                  <Lotus />
                  <Rosette />
                  <Lotus />
                </span>
              </span>
            ))}
            <span className="coin">
              {names.map((n) => Array.from(n)[0]).join(" · ")}
            </span>
          </span>
          <span className="ceremony-date">{writtenDate(weddingDate)}</span>
        </button>
      );
    case "title":
      return (
        <>
          <Lotus />
          <small>With our families</small>
          <Names names={names} />
          <div className="ceremony-date">{writtenDate(weddingDate)}</div>
        </>
      );
    case "note":
      return (
        <>
          <Lotus />
          <p className="script-text">{invitationMessage}</p>
          <div className="gold-rule">◆</div>
        </>
      );
    case "finale":
      return (
        <>
          <Rosette />
          <h1>Join us</h1>
          <span className="dedication">
            Your presence would mean the world to us.
          </span>
          <small>{names.join(" & ")}</small>
        </>
      );
  }
}
export default edition(Sacred, (root, beat) => {
  const t = gsap.timeline();
  if (beat.scene === "cover")
    return t
      .to(root.querySelector(".coin"), {
        scale: 0,
        rotation: 90,
        duration: 0.4,
      })
      .to(
        root.querySelectorAll(".door"),
        {
          rotationY: (i) => (i ? 112 : -112),
          duration: 0.95,
          ease: "power2.inOut",
        },
        0.18,
      );
  return t.to(root.querySelector(".composition"), {
    clipPath: "circle(0% at 50% 50%)",
    duration: 0.48,
    ease: "power2.in",
  });
});

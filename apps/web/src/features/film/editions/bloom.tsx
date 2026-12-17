import { gsap } from "gsap";
import { edition, Names, type SceneProps } from "./base";
import { writtenDate } from "../plan";
import "@fontsource/cormorant-garamond/latin-500-italic.css";
import "./bloom.css";
function Blossom({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={"translate(" + x + " " + y + ") scale(" + scale + ")"}>
      <g className="blossom">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <g key={i} transform={"rotate(" + i * 51.43 + ")"}>
            <path
              d="M0 3C-9 -3 -22 -34 -4 -31Q1 -36 6 -30C21 -29 8 -4 0 3"
              fill={i % 2 ? "#f4c0b0" : "#ffdacc"}
              stroke="#ce8569"
              strokeWidth=".5"
            />
            <path
              d="M0 -4L-4 -22M1 -6L4 -17"
              stroke="#d88070"
              strokeWidth=".8"
            />
          </g>
        ))}
        <circle r="7" fill="#c38234" />
        <circle
          r="8"
          stroke="#684d20"
          strokeWidth="3"
          strokeDasharray="1 3"
          fill="none"
        />
      </g>
    </g>
  );
}
function Garden() {
  return (
    <svg className="botany" viewBox="0 0 320 176" aria-hidden="true">
      {[-1, 1].map((side) => (
        <g key={side} transform={"translate(160 171) scale(" + side + " 1)"}>
          <path
            d="M0 0Q-35 -74 -141 -112M0 0Q-40 -21 -59 -136M0 -1Q-34 -54 -148 -44"
            stroke="#65764f"
            fill="none"
            strokeWidth="2"
          />
          {[
            [-119, -101, -57],
            [-108, -96, 15],
            [-76, -80, -32],
            [-51, -93, 15],
            [-39, -66, 46],
            [-54, -114, -37],
            [-88, -43, -76],
            [-120, -45, -28],
            [-63, -29, -115],
            [-27, -20, -88],
          ].map(([x, y, a], i) => (
            <g
              key={i}
              transform={"translate(" + x + " " + y + ") rotate(" + a + ")"}
            >
              <path
                d="M0 0Q-24 -24 -3 -46Q14 -27 0 0"
                fill={["#405f46", "#6e8960", "#94a577"][i % 3]}
              />
              <path d="M0 0L-3 -41" stroke="#e5e5c1" strokeWidth=".7" />
            </g>
          ))}
          <Blossom x={-126} y={-104} scale={side === 1 ? 0.7 : 0.48} />
          <Blossom x={-57} y={-128} scale={side === 1 ? 0.48 : 0.85} />
          <Blossom x={-69} y={-52} scale={0.77} />
        </g>
      ))}
      <path
        d="M160 168Q150 95 170 48"
        stroke="#6b8a5c"
        fill="none"
        strokeWidth="2"
      />
      <Blossom x={169} y={53} scale={1.25} />
      <Blossom x={129} y={96} scale={0.83} />
      <Blossom x={208} y={100} scale={0.64} />
    </svg>
  );
}
function Bloom({ record, beat, act }: SceneProps) {
  if (record.type !== "WEDDING") return null;
  const { coupleNames: names, weddingDate, invitationMessage } = record.content;
  switch (beat.scene) {
    case "cover":
      return (
        <button
          className="open-object"
          onClick={act}
          aria-label="Lift the flower seal"
        >
          <small>A wedding invitation</small>
          <span className="garden-post">
            <Garden />
            <span className="fold" />
            <span className="post-seal">❧</span>
          </span>
          <span className="garden-names">{names.join(" & ")}</span>
        </button>
      );
    case "title":
      return (
        <>
          <Garden />
          <Names names={names} />
          <small>{writtenDate(weddingDate)}</small>
        </>
      );
    case "note":
      return (
        <>
          <span className="garden-names">Our invitation</span>
          <p className="script-text">{invitationMessage}</p>
          <Garden />
        </>
      );
    case "finale":
      return (
        <>
          <Garden />
          <h1>With love,</h1>
          <div className="garden-names">{names.join(" & ")}</div>
          <Garden />
        </>
      );
  }
}
export default edition(Bloom, (root, beat) => {
  const t = gsap.timeline();
  if (beat.scene === "cover")
    return t
      .to(root.querySelector(".post-seal"), {
        scale: 0.15,
        rotation: 40,
        opacity: 0,
        duration: 0.32,
      })
      .to(root.querySelector(".fold"), {
        rotationX: 170,
        transformOrigin: "top",
        duration: 0.62,
      })
      .to(root.querySelector(".garden-post"), {
        y: 90,
        opacity: 0,
        duration: 0.36,
      });
  return t.to(root.querySelector(".composition"), {
    opacity: 0,
    y: -35,
    duration: 0.38,
  });
});

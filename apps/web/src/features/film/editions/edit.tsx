import { gsap } from "gsap";
import { edition, Portrait, type SceneProps } from "./base";
import { writtenDate } from "../plan";
import "@fontsource/bodoni-moda/latin-400.css";
import "./edit.css";
function Edit({ record, beat, act }: SceneProps) {
  if (record.type !== "WEDDING") return null;
  const {
    coupleNames: names,
    weddingDate,
    invitationMessage,
    story,
  } = record.content;
  const [year, month, day] = weddingDate ? weddingDate.split("-") : ["YYYY", "MM", "DD"];
  switch (beat.scene) {
    case "cover":
      return (
        <button
          className="open-object"
          aria-label="Open the magazine"
          onClick={act}
        >
          <span className="folio">
            <Portrait record={record} />
            <span className="running">
              THE WEDDING{" "}
              <span>
                Nº {month} / {year}
              </span>
            </span>
            <span className="mast">EDIT</span>
            {!record.media.length && (
              <span className="amp" aria-hidden="true">
                &amp;
              </span>
            )}
            <span className="issue">{names.join(" & ")}</span>
            <span className="running">
              SPECIAL ISSUE{" "}
              <span>
                {day}.{month}.{year}
              </span>
            </span>
          </span>
        </button>
      );
    case "title":
      return (
        <>
          <small>01 &nbsp; / &nbsp; The couple</small>
          <h1>
            {names[0]}
            <em>&amp;</em>
            {names[1]}
          </h1>
          {story && <p className="script-text">{story}</p>}
          <div className="side-rule">{writtenDate(weddingDate)}</div>
        </>
      );
    case "note":
      return (
        <>
          <small>02 &nbsp; / &nbsp; The invitation</small>
          <h1>From us</h1>
          <p className="script-text">{invitationMessage}</p>
          <span className="side-rule">{names.join(" & ")}</span>
        </>
      );
    case "finale":
      return (
        <>
          <small>The Wedding Edit &nbsp; / &nbsp; Back cover</small>
          <h1>
            See you
            <br />
            there.
          </h1>
          <span className="side-rule">{names.join(" & ")}</span>
          <div className="barcode" aria-hidden="true" />
          <small>{writtenDate(weddingDate)}</small>
        </>
      );
  }
}
export default edition(Edit, (root, beat) =>
  gsap
    .timeline()
    .to(
      root.querySelector(beat.scene === "cover" ? ".folio" : ".composition"),
      {
        xPercent: -16,
        clipPath: "inset(0 100% 0 0)",
        duration: 0.55,
        ease: "power3.inOut",
      },
    ),
);

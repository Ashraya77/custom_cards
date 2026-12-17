import { gsap } from "gsap";
import { edition, Portrait, type SceneProps } from "./base";
import { writtenDate } from "../plan";
import "@fontsource/bebas-neue/latin-400.css";
import "./reel.css";
function Reel({ record, beat, act }: SceneProps) {
  if (record.type !== "BIRTHDAY") return null;
  const invite = record.content.mode === "INVITATION";
  const {
    recipientName: name,
    senderName: sender,
    date,
    message,
    closingMessage,
  } = record.content;
  switch (beat.scene) {
    case "cover":
      return (
        <button
          className="open-object"
          onClick={act}
          aria-label="Start the projector"
        >
          <small>35 mm &nbsp; / &nbsp; {invite ? "You’re invited" : "A private screening"}</small>
          <span className="strip">
            <Portrait record={record} />
            <span className="leader">3</span>
          </span>
          <span className="reel-title">
            {invite ? "A party" : "A film"}
            <br />
            <i>{invite ? "invitation" : "about you"}</i>
          </span>
          <span className="byline">By {sender}</span>
        </button>
      );
    case "title":
      return (
        <>
          <small>{date ? writtenDate(date) : "A birthday special"}</small>
          <span className="byline">{invite ? "Celebrating" : "Happy birthday"}</span>
          <h1>{name}</h1>
          <div className="reel-diamond">✦</div>
        </>
      );
    case "note":
      return (
        <>
          <small>A letter from {sender}</small>
          <p className="script-text">{message}</p>
          <div className="reel-diamond">✦</div>
        </>
      );
    case "finale":
      return (
        <>
          <div className="roll">
            <small>Starring</small>
            <h2>{name}</h2>
            <small>Made with love by</small>
            <h2>{sender}</h2>
          </div>
          {closingMessage && <div className="dedication">{closingMessage}</div>}
          <div className="byline">Fin.</div>
        </>
      );
  }
}
export default edition(Reel, (root, beat) => {
  const t = gsap.timeline();
  if (beat.scene === "cover")
    t.to(root.querySelector(".strip"), {
      xPercent: -120,
      rotation: -6,
      ease: "power2.in",
      duration: 0.55,
    });
  return t.to(root.querySelector(".composition"), {
    clipPath: "inset(50% 0)",
    duration: 0.31,
    ease: "power2.inOut",
  });
});

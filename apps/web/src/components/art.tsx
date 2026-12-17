import { Heart } from "./ui";
export function Envelope() {
  return (
    <span className="envelope">
      <span className="seal">♥</span>
    </span>
  );
}
export function Story({ wedding = false }: { wedding?: boolean }) {
  return (
    <span className={wedding ? "story vows" : "story wish"}>
      <span className="photo" />
      {wedding ? (
        <span className="invite">
          <small>WE’RE GETTING MARRIED</small>Olivia <i>&amp;</i> James
          <small>12 · 06 · 2027</small>
        </span>
      ) : (
        <span className="wishtext">
          Happy Birthday,
          <br />
          <i>Mia!</i>
          <Heart />
        </span>
      )}
    </span>
  );
}
export function HeroArt() {
  return (
    <div className="collage" aria-hidden="true">
      <div className="paper">
        <Story wedding />
      </div>
      <div className="device">
        <Story />
      </div>
      <Envelope />
      <svg
        className="doodles"
        viewBox="0 0 600 520"
        fill="none"
        strokeLinecap="round"
      >
        <path
          d="M37 109l-26-9m33-8L23 70m39 13L54 54"
          stroke="#ba435c"
          strokeWidth="4"
        />
        <path
          d="M349 8q1 31 23 33-22 1-23 32-3-31-23-32 21-2 23-33M385 37q1 16 12 17-11 1-12 17-2-16-12-17 11-1 12-17M40 337q2 24 17 26-15 1-17 26-2-25-17-26 15-2 17-26"
          fill="#d29a46"
        />
        <path
          d="M482 448c79 17 127-40 89-40-38 0-13 70 28 68"
          stroke="#af3551"
          strokeWidth="2"
        />
      </svg>
      <Heart />
    </div>
  );
}

import Link from "next/link";

export default function Unavailable() {
  return (
    <div className="film-notice">
      <h1>This celebration isn’t available</h1>
      <p>
        Check the link with the person who sent it. They may still be getting it
        ready.
      </p>
      <Link className="link" href="/">Return to Dearly</Link>
    </div>
  );
}

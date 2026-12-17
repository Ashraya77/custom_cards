import { Suspense } from "react";
import { Create, Action, Heart } from "../components/ui";
import { HeroArt, Envelope } from "../components/art";
import { Reveal } from "../components/movement";
import { Occasions } from "../features/catalog";
import Loading from "./templates/loading";

function Steps() {
  return (
    <section className="wrap section" id="how">
      <h2>How it works</h2>
      <div className="steps">
        {["Make it personal", "Create your surprise", "Share the magic"].map(
          (label, i) => (
            <Reveal key={label}>
              <div className="mini" aria-hidden="true">
                {i === 0 ? (
                  <span className="note">
                    Dear Mia, <Heart />
                  </span>
                ) : i === 1 ? (
                  <Envelope />
                ) : (
                  <span className="bubble">
                    A little something for you ♡<b>dearly / mia</b>
                  </span>
                )}
              </div>
              <h3>
                {i + 1}. {label}
              </h3>
              <p>
                {
                  [
                    "Choose a template and add your photos.",
                    "Write a message and watch it come to life.",
                    "Send one link. Let them open it anywhere.",
                  ][i]
                }
              </p>
            </Reveal>
          ),
        )}
      </div>
    </section>
  );
}
export default function Home() {
  return (
    <>
      <section className="wrap hero">
        <div className="lead">
          <h1>
            Some moments
            <br /> deserve more
            <br />{" "}
            <i>
              than a{" "}
              <span>
                message.
                <svg aria-hidden="true" viewBox="0 0 300 22">
                  <path d="M3 18Q130 -5 297 11Q136 6 3 21Z" fill="#d88088" />
                </svg>
              </span>
            </i>
          </h1>
          <p>
            Create a birthday surprise, party invitation or wedding invitation.
            <br /> Share a link. Make their day.
          </p>
          <div className="actions">
            <Create />
            <Action secondary href="/templates">
              Explore templates
            </Action>
          </div>
        </div>
        <HeroArt />
      </section>
      <section id="occasions" className="section">
        <div className="wrap">
          <h2>
            What are we <i>celebrating?</i>
          </h2>
          <Suspense fallback={<Loading />}>
            <Occasions />
          </Suspense>
        </div>
      </section>
      <Steps />
      <section className="section close">
        <Heart />
        <h2>
          Give them something
          <br /> they’ll <i>remember.</i>
        </h2>
        <Create />
      </section>
    </>
  );
}

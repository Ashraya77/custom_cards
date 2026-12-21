import { useRef, useState } from "react";
import { AccessCode } from "./recovery";
import { themes } from "../film/theme";
import { celebrationUrl, type Celebration, type Template } from "@dearly/shared";
import { editor, reason } from "./model";
import Link from "next/link";
import { motion } from "motion/react";
import { type Fields } from "./model";
import type { UseFormReturn } from "react-hook-form";
import { Heart } from "../../components/ui";
export function Customize({
  form,
  template,
  photoCount,
}: {
  form: UseFormReturn<Fields>;
  template: Template;
  photoCount: number;
}) {
  const wedding = template.type === "WEDDING";
  return (
    <>
      <fieldset>
        <legend>Choose a palette</legend>
        {template.customization.themes.map((k) => {
          const [label, bg, color, paper] = themes[k];
          return (
            <label key={k} className="palette">
              <motion.span
                whileTap={{ scale: 0.96 }}
                style={{ background: bg, color }}
              >
                <Heart />
                {wedding ? "A & J" : "For you"}
              </motion.span>
              <span>
                {label}
                <span className="dots">
                  {[bg, color, paper].map((c) => (
                    <i key={c} style={{ background: c }} />
                  ))}
                </span>
              </span>
              <input type="radio" value={k} {...form.register("theme")} />
            </label>
          );
        })}
      </fieldset>
      {"ornaments" in template.customization && (
        <label className="tune">
          <input type="checkbox" {...form.register("ornaments")} /> Show lotus
          and mandala motifs
        </label>
      )}
      <label className="tune">
        <input type="checkbox" {...form.register("music")} /> Offer background
        music
      </label>
      <p>A gentle melody they can play when they’re ready.</p>
      {photoCount > 1 && (
        <label className="tune">
          <input type="checkbox" {...form.register("autoplay")} /> Advance photos automatically
        </label>
      )}
    </>
  );
}
export function DeleteCelebration({
  id,
  template,
}: {
  id: string;
  template: string;
}) {
  const [removing, set] = useState(false),
    [message, notify] = useState("");
  async function remove() {
    if (
      removing ||
      !confirm(
        "Permanently delete this celebration and its photos? Its link will stop working.",
      )
    )
      return;
    set(true);
    try {
      await editor("/" + id, "DELETE");
      localStorage.removeItem("published:" + id);
      localStorage.removeItem("recovered:" + id);
      sessionStorage.removeItem("dearly:" + id);
      const key = "dearly:" + template;
      if (localStorage.getItem(key) === id) {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
      }
      location.replace("/manage");
    } catch (e) {
      notify(reason(e));
      set(false);
    }
  }
  return (
    <div className="remove-record">
      <button disabled={removing} type="button" onClick={remove}>
        {removing ? "Deleting…" : "Delete celebration"}
      </button>
      {message && <p role="alert">{message}</p>}
    </div>
  );
}
export function Success({ record: c }: { record: Celebration }) {
  const url = celebrationUrl(process.env.WEB_ORIGIN!, c.slug!);
  const [message, notify] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const [, background, color] = themes[c.settings.theme];
  const birthday = c.type === "BIRTHDAY";
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      notify("Link copied.");
    } catch {
      input.current?.focus();
      input.current?.select();
      notify("Link selected. Use your device’s Copy command.");
    }
  }
  async function share() {
    try {
      await navigator.share({ url, title: "A celebration for you" });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) await copy();
    }
  }
  return (
    <motion.div
      initial={{ opacity: 0.65, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="studio done"
    >
      <div className="souvenir" style={{ background, color }}>
        {c.media[0] ? (
          <div
            className="snapshot"
            style={{
              backgroundImage: "url(" + c.media[0].url + "?size=mobile)",
            }}
          />
        ) : (
          <Heart />
        )}
        <div>
          <small>{birthday ? (c.content.mode === "INVITATION" ? "Birthday invitation" : "Happy birthday") : "Wedding invitation"}</small>
          <h2>
            {c.type === "BIRTHDAY"
              ? c.content.recipientName
              : c.content.coupleNames.join(" & ")}
          </h2>
        </div>
      </div>
      <h1>Your link is ready</h1>
      {["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname) && (
        <p>This local link only works on this computer.</p>
      )}
      <textarea
        ref={input}
        rows={2}
        readOnly
        aria-label="Public link"
        value={url}
        onFocus={(e) => e.target.select()}
      />
      <div className="actions">
        <button className="btn" onClick={copy}>
          Copy link
        </button>
        {typeof navigator.share === "function" && (
          <button onClick={share}>Share</button>
        )}
        <a href={url} className="link">
          Open celebration
        </a>
      </div>
      <div role="status">{message}</div>
      <div className="manage-links">
        <a
          href={
            "/create/" +
            c.type.toLowerCase() +
            "?template=" +
            c.templateKey +
            "&id=" +
            c.id
          }
        >
          Return to editing
        </a>
        <Link href="/templates">Create another</Link>
      </div>
      <p>
        Anyone who knows or guesses this link can view it. Find it under{" "}
        <Link className="link" href="/manage">
          My celebrations
        </Link>{" "}
        in this browser.
      </p>
      <AccessCode id={c.id} />
      <DeleteCelebration id={c.id} template={c.templateKey} />
    </motion.div>
  );
}

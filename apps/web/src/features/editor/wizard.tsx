"use client";
import { themes } from "../film/theme";
import { useKeyboard } from "../../hooks/use-keyboard";
import { useState, useRef } from "react";
import { motion } from "motion/react";
import { useWatch } from "react-hook-form";
import {
  birthdayContent,
  suggestSlug,
  type Template,
  type Celebration,
} from "@dearly/shared";
import { Heart, Arrow } from "../../components/ui";
import { useDraft } from "./draft";
import { documentFor, type Fields, editor, reason, RequestError } from "./model";
import { PublicLink, useAvailability } from "./public-link";
import { Photos } from "./photos";
import { PersonalStory } from "./story";
import { Customize, Success, DeleteCelebration } from "./customize";

const steps = ["Details", "Message", "Photos", "Style", "Review"];
const birthday = [
  "I hope this year brings you more slow mornings, loud laughs and days you wish would never end. Happy birthday!",
  "If I could wrap up every good memory we’ve made and give it to you today, I would. Here are a few of my favorites.",
];
const weddingNotes = [
  "We’re getting married! We’d love to have you beside us as we make our vows and dance the night away.",
  "Our favorite part of this story is the people we get to share it with. Please join us for our wedding.",
];
type Field = keyof Fields;

export function Wizard({
  template,
  requested,
}: {
  template: Template;
  requested?: string;
}) {
  const d = useDraft(template, requested);
  useKeyboard();
  const { form, step, go, photos } = d;
  const {
    register,
    formState: { errors },
    setError,
    clearErrors,
  } = form;
  const f = useWatch({ control: form.control }) as Fields;
  const wedding = template.type === "WEDDING";
  const linkValue = d.customSlug ?? suggestSlug(wedding
    ? { coupleNames: [f.first, f.second] }
    : { recipientName: f.recipientName });
  const choosing = step === 4 && !d.live && !d.published;
  const check = useAvailability(linkValue, choosing);
  const [busy, setBusy] = useState(false);
  const [warning, warn] = useState("");
  const [editing, edit] = useState(false);
  const lock = useRef(false);
  const max = birthdayContent.shape.message.maxLength!;
  const hasCover = ["birthday-film", "wedding-editorial"].includes(template.id);
  const headings = [
    wedding ? "Who’s getting married?" : "Who’s it for?",
    wedding ? "Invite them in" : "Say it your way",
    "Add your memories",
    "Make it yours",
    "One last look",
  ];
  const intro = [
    wedding
      ? "Start with the two of you and the details of your day."
      : "Start with their name and how you’d like to sign your wish.",
    "Write from the heart, or make one of these notes your own.",
    hasCover
      ? "Your first photo appears on the cover. Photos are optional."
      : "Arrange your photos in the order you’d like them to appear, or skip this step.",
    "Choose the colors and sound of your celebration.",
    template.name,
  ];
  if (d.published) return <Success record={d.published} />;
  if (!d.ready)
    return (
      <section className="studio status">
        {d.problem ? (
          <>
            <p role="alert">{d.problem}</p>
            <button onClick={d.retry}>Retry</button>
            <button onClick={d.restart}>Start fresh</button>
          </>
        ) : (
          "Opening your celebration…"
        )}
      </section>
    );
  function field(
    name: Field,
    label: string,
    placeholder = "",
    type = "text",
    optional = false,
  ) {
    return (
      <label className="entry">
        {label}
        {optional && <span> · Optional</span>}
        {type === "textarea" ? (
          <textarea
            rows={6}
            placeholder={placeholder}
            aria-invalid={!!errors[name]}
            {...register(name)}
          />
        ) : (
          <input
            type={type}
            placeholder={placeholder}
            aria-invalid={!!errors[name]}
            {...register(name)}
          />
        )}
        {errors[name] && <strong role="alert">{errors[name]?.message}</strong>}
      </label>
    );
  }
  function jump(n: number) {
    warn("");
    clearErrors();
    go(n);
  }
  function back() {
    if (busy || d.uploading) return;
    if (step === 0 && !editing) {
      location.assign("/templates");
      return;
    }
    jump(editing ? 4 : step - 1);
    edit(false);
  }
  function validate() {
    clearErrors();
    const parsed = documentFor(template, form.getValues());
    if (parsed.success) return true;
    let first: Field | undefined;
    let target = 0;
    for (const issue of parsed.error.issues) {
      const raw = issue.path[1];
      const name = (
        raw === "coupleNames"
          ? issue.path[2] === 0
            ? "first"
            : "second"
          : raw === "invitationMessage"
            ? "message"
            : raw
      ) as Field;
      const at =
        name === "story" || name === "message" || name === "closingMessage"
          ? 1
          : 0;
      if (step === 0 && !editing && at !== 0) continue;
      if (!first) {
        first = name;
        target = at;
      }
      setError(name, {
        message:
          name === "directionsUrl"
            ? "Enter a complete http or https address."
            : issue.code === "too_small"
              ? "Please fill in this field."
              : issue.message,
      });
    }
    if (!first) return true;
    if (step !== target) go(target);
    const focus = first;
    requestAnimationFrame(() => form.setFocus(focus));
    return false;
  }
  async function advance(action: "next" | "preview" | "publish") {
    if (lock.current || d.uploading) return;
    if (action === "publish" && choosing && !check.available) return;
    warn("");
    if (!validate()) return;
    if (step === 0 && !editing) {
      jump(1);
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      if (!(await d.save())) return;
      if (action === "preview") {
        location.assign("/preview/" + d.id.current);
        return;
      }
      if (action === "publish") {
        const record = await editor<Celebration>(
          "/" + d.id.current + (d.live ? "" : "/publish"),
          d.live ? "GET" : "POST",
          d.live ? undefined : { slug: check.slug },
        );
        d.finish(record);
      } else {
        jump(editing ? 4 : step + 1);
        edit(false);
      }
    } catch (e) {
      if (e instanceof RequestError && e.code === "SLUG_TAKEN") check.retry();
      else warn(reason(e));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const notes = wedding ? weddingNotes : birthday;
  const review = [
    wedding
      ? [
          f.first + " & " + f.second,
          f.weddingDate,
          f.time + " " + f.timezone,
          f.venue,
          f.directionsUrl,
        ]
          .filter(Boolean)
          .join("\n")
      : [f.recipientName + " · From " + f.senderName, f.date]
          .filter(Boolean)
          .join("\n"),
    [f.story, f.message, f.closingMessage].filter(Boolean).join("\n"),
    photos.length + (photos.length === 1 ? " photo" : " photos"),
    themes[f.theme][0] +
      " · Music " +
      (f.music ? "on" : "off") +
      ("ornaments" in template.customization
        ? f.ornaments
          ? " · Ornamental"
          : " · Plain"
        : ""),
  ];
  return (
    <div className="studio">
      <div className="editor-nav">
        <button
          type="button"
          onClick={back}
          disabled={busy || d.uploading}
          aria-label="Go back"
        >
          ←
        </button>
        <button
          type="button"
          className="logo"
          onClick={() => location.assign("/")}
        >
          Dearly
          <Heart />
        </button>
        <span aria-live="polite">
          {d.state.startsWith("Save failed") ? "Not saved" : d.state}
        </span>
      </div>
      <div className="workspace">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void advance(step === 4 ? "publish" : "next");
          }}
        >
          {d.live && (
            <p className="live-note">
              Published · Saved edits are visible to anyone with the link.
            </p>
          )}
          <div className="progress-label">
            <b>Step {step + 1} of 5</b>
            {steps[step]}
          </div>
          <div className="track">
            {steps.map((s, i) => (
              <span key={s} className={i <= step ? "filled" : ""} />
            ))}
          </div>
          <motion.div
            key={step}
            initial={{ opacity: 0.65, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.18 }}
          >
            <h1>{headings[step]}</h1>
            <p className="intro">{intro[step]}</p>
            <fieldset disabled={busy}>
              {step === 0 &&
                (wedding ? (
                  <>
                    <div className="duo">
                      {field("first", "First partner", "Olivia")}
                      {field("second", "Second partner", "James")}
                    </div>
                    <div className="duo">
                      {field("weddingDate", "Wedding date", "", "date")}
                      {field("time", "Time", "", "time")}
                    </div>
                    <label className="entry">
                      Timezone
                      <select {...register("timezone")}>
                        {Array.from(
                          new Set([
                            f.timezone,
                            "UTC",
                            ...Intl.supportedValuesOf("timeZone"),
                          ]),
                        ).map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                    </label>
                    {field("venue", "Venue", "The garden at…")}
                    {field(
                      "directionsUrl",
                      "Directions link",
                      "https://",
                      "url",
                      true,
                    )}
                  </>
                ) : (
                  <>
                    {field(
                      "recipientName",
                      "Their name",
                      "Who are you celebrating?",
                    )}
                    {field("senderName", "Your name", "How they know you")}
                    {field("date", "Birthday", "", "date", true)}
                  </>
                ))}
              {step === 1 && (
                <>
                  {field(
                    "message",
                    wedding ? "Invitation message" : "Birthday message",
                    "I’ve been thinking about…",
                    "textarea",
                  )}
                  <div className="count">
                    {f.message.length} / {max}
                  </div>
                  {"story" in template.customization && (
                    <>
                      {field(
                        "story",
                        "Our story",
                        "How did you meet?",
                        "textarea",
                        true,
                      )}
                      <div className="count">{f.story?.length ?? 0} / 1500</div>
                    </>
                  )}
                  <div className="suggestions">
                    <b>Need a little inspiration?</b>
                    {notes.map((note) => (
                      <button
                        type="button"
                        key={note}
                        onClick={() => {
                          if (
                            !f.message ||
                            confirm("Replace your current message?")
                          ) {
                            form.setValue("message", note);
                            clearErrors("message");
                            form.setFocus("message");
                          }
                        }}
                      >
                        {note} <span>＋</span>
                      </button>
                    ))}
                  </div>
                  {!wedding && (
                    <>
                      {field(
                        "closingMessage",
                        "Closing line",
                        "With all my love",
                        "text",
                        true,
                      )}
                      <div className="count">
                        {f.closingMessage.length} /{" "}
                        {
                          birthdayContent.shape.closingMessage.unwrap()
                            .maxLength
                        }
                      </div>
                    </>
                  )}
                </>
              )}
              {step === 2 && (
                <Photos
                  cover={hasCover}
                  id={d.id.current}
                  photos={photos}
                  change={d.setPhotos}
                  pending={d.pending}
                />
              )}
              {step === 3 && <Customize template={template} form={form} />}
              {step === 4 && (
                <>
                  <PublicLink
                    live={d.live}
                    value={linkValue}
                    custom={d.customSlug !== undefined}
                    choose={d.chooseSlug}
                    check={check}
                  />
                  {review.map((v, i) => (
                    <div key={i} className="summary">
                      <div>
                        <b>{steps[i]}</b>
                        <p>{v}</p>
                        {i === 2 && (
                          <div className="strips">
                            {photos.map((p) => (
                              <div
                                key={p.id}
                                className="thumb"
                                style={{
                                  backgroundImage: "url(" + p.url + ")",
                                }}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        className="link"
                        aria-label={"Edit " + steps[i]}
                        onClick={() => {
                          edit(true);
                          jump(i);
                        }}
                      >
                        Edit
                      </button>
                    </div>
                  ))}
                  <button
                    className="open-preview"
                    type="button"
                    onClick={() => advance("preview")}
                  >
                    Full-screen preview ↗
                  </button>
                </>
              )}
            </fieldset>
          </motion.div>
          {d.problem && (
            <p role="alert">
              {d.problem}
              <button type="button" onClick={() => d.setProblem("")}>
                Dismiss
              </button>
            </p>
          )}
          {warning && <p role="alert">{warning} Try again.</p>}
          {d.state.startsWith("Save failed") && (
            <div role="alert">
              {d.state}{" "}
              <button className="link" type="button" onClick={() => d.save()}>
                Retry
              </button>
            </div>
          )}
          {d.uploading && (
            <p role="status">Finish photo changes before continuing.</p>
          )}
          {step === 4 && (
            <DeleteCelebration id={d.id.current} template={template.id} />
          )}
          <div className="bar">
            <button type="button" disabled={busy || d.uploading} onClick={back}>
              Back
            </button>
            <button
              type="submit"
              className="btn"
              disabled={busy || d.uploading || (choosing && !check.available)}
            >
              {busy
                ? "Saving…"
                : step === 4
                  ? d.live
                    ? "Done"
                    : "Publish"
                  : editing
                    ? "Return to review"
                    : "Continue"}{" "}
              <Arrow />
            </button>
          </div>
        </form>
        <aside>
          <small>Live preview</small>
          <div className="phone">
            <PersonalStory live wedding={wedding} f={f} photos={photos} />
          </div>
          <p>{template.name}</p>
        </aside>
      </div>
    </div>
  );
}

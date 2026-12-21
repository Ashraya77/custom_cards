"use client";
import { AccessCode } from "./recovery";
import { themes } from "../film/theme";
import { useKeyboard } from "../../hooks/use-keyboard";
import { useState, useRef } from "react";
import { motion } from "motion/react";
import { useWatch } from "react-hook-form";
import {
  birthdayFields,
  suggestSlug,
  type Template,
  type Celebration,
} from "@dearly/shared";
import { Heart, Arrow } from "../../components/ui";
import { useDraft } from "./draft";
import { documentFor, type Fields, editor, reason, RequestError } from "./model";
import { PublicLink, useAvailability } from "./public-link";
import { Photos } from "./photos";
import { LivePreview } from "./story";
import { Customize, Success, DeleteCelebration } from "./customize";

const steps = ["Details", "Message", "Photos", "Style", "Review"];
const birthday = [
  "I hope this year brings you more slow mornings, loud laughs and days you wish would never end. Happy birthday!",
  "If I could wrap up every good memory we’ve made and give it to you today, I would. Here are a few of my favorites.",
];
const partyNotes = [
  "Come celebrate with us! Join us for birthday cake, music and an afternoon with our favorite people.",
  "We’re throwing a birthday party and we’d love to see you there. Bring your best dance moves!",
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
  const invitation = !wedding && f.mode === "INVITATION";
  const linkValue = d.customSlug ?? suggestSlug(wedding
    ? { coupleNames: [f.first, f.second] }
    : { recipientName: f.recipientName, mode: f.mode });
  const choosing = step === 4 && !d.live && !d.published;
  const check = useAvailability(linkValue, choosing);
  const [busy, setBusy] = useState(false);
  const [warning, warn] = useState("");
  const [editing, edit] = useState(false);
  const lock = useRef(false);
  const max = birthdayFields.message.maxLength!;
  const hasCover = ["birthday-film", "wedding-editorial"].includes(template.id);
  const headings = [
    wedding ? "Who’s getting married?" : "Who’s it for?",
    wedding || invitation ? "Invite them in" : "Say it your way",
    "Add your memories",
    "Make it yours",
    "One last look",
  ];
  const intro = [
    wedding
      ? "Start with the two of you and the details of your day."
      : "Choose how you’d like to celebrate.",
    invitation
      ? "Let guests know what to expect or what to bring."
      : "Write from the heart, or make one of these notes your own.",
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
            <button onClick={() => location.assign("/manage")}>Recover editing access</button>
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
    const binding = register(name, {
      onChange: () => {
        if (errors[name]) clearErrors(name);
      },
    });
    return (
      <label className="entry">
        {label}
        {optional && <span> · Optional</span>}
        {type === "textarea" ? (
          <textarea
            rows={6}
            placeholder={placeholder}
            aria-invalid={!!errors[name]}
            {...binding}
          />
        ) : (
          <input
            type={type}
            placeholder={placeholder}
            aria-invalid={!!errors[name]}
            {...binding}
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
            : name === "weddingDate" ? "Choose a valid wedding date."
            : name === "eventDate" ? "Choose a valid party date."
            : name === "time" ? "Choose a time for the event."
            : name === "timezone" ? "Choose the event’s local timezone."
            : name === "venue" && issue.code === "too_small" ? "Enter a venue or address."
            : issue.code === "too_small" ? "Please fill in this field."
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
        location.assign("/preview/" + d.id.current + (requested ? "?edit=1" : ""));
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
  const notes = wedding ? weddingNotes : invitation ? partyNotes : birthday;
  const review = [
    wedding || invitation
      ? [
          wedding ? f.first + " & " + f.second : "Birthday Invitation · " + f.recipientName + " · From " + f.senderName,
          wedding ? f.weddingDate : f.eventDate,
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
              <button key={s} type="button" className={i <= step ? "filled" : ""}
                aria-label={"Go to " + s} aria-current={step === i ? "step" : undefined}
                disabled={busy || d.uploading || i >= step}
                onClick={() => { edit(step === 4 || editing); jump(i); }} />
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
                  <div className="duo">
                    {field("first", "First partner", "Olivia")}
                    {field("second", "Second partner", "James")}
                  </div>
                ) : (
                  <>
                    <fieldset className="birthday-mode">
                      <legend>Birthday experience</legend>
                      <div>
                        {(["SURPRISE", "INVITATION"] as const).map((mode) => (
                          <label key={mode}>
                            <span className="mode-icon">
                              <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
                                {mode === "SURPRISE" ? (
                                  <path d="M5 15v13h22V15M3 10h26v5H3zM16 10v18M16 10C0 10 8-5 16 10C24-5 32 10 16 10Z" />
                                ) : (
                                  <path d="M3 11 16 3l13 8v16H3zM3 11l13 9 13-9M3 27l10-9m16 9L19 18" />
                                )}
                              </svg>
                              <input type="radio" {...register("mode")} value={mode} />
                            </span>
                            <b>{mode === "SURPRISE" ? "Birthday Surprise" : "Birthday Invitation"}</b>
                            <span>{mode === "SURPRISE"
                              ? "Send a wish with photos and a personal note."
                              : "Invite guests with a time, place and countdown."}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    {field(
                      "recipientName",
                      invitation ? "Birthday person’s name" : "Their name",
                      "Who are you celebrating?",
                    )}
                    {field("senderName", invitation ? "Host’s name" : "Your name", invitation ? "Who’s inviting guests?" : "How they know you")}
                    {!invitation && field("date", "Birthday", "", "date", true)}
                  </>
                ))}
              {step === 0 && (wedding || invitation) && (
                <>
                  {invitation && <p className="party-intro">Party details · Required unless marked optional</p>}
                  <div className="duo">
                    {wedding
                      ? field("weddingDate", "Wedding date", "", "date")
                      : field("eventDate", "Party date", "", "date")}
                    {field("time", "Time", "", "time")}
                  </div>
                  <label className="entry">
                    Timezone
                    <select {...register("timezone")} aria-invalid={!!errors.timezone}>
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
                    {errors.timezone && <strong role="alert">{errors.timezone.message}</strong>}
                  </label>
                  {field("venue", wedding ? "Venue" : "Venue or address", "The garden at…")}
                  {field(
                    "directionsUrl",
                    "Directions link",
                    "https://",
                    "url",
                    true,
                  )}
                </>
              )}
              {step === 1 && (
                <>
                  {field(
                    "message",
                    wedding || invitation ? "Invitation message" : "Birthday message",
                    invitation ? "Tell guests about the party…" : "I’ve been thinking about…",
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
                          birthdayFields.closingMessage.unwrap().maxLength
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
              {step === 3 && <Customize template={template} form={form} photoCount={photos.length} />}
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
                                  backgroundImage: "url(" + p.url + "?size=mobile)",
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
          {step === 4 && <AccessCode id={d.id.current} />}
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
        <LivePreview template={template} fields={f} photos={photos} step={step} />
      </div>
    </div>
  );
}

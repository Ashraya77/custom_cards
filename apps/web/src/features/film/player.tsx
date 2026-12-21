"use client";
import Link from "next/link";
import {
  useEffect,
  useCallback,
  useLayoutEffect,
  useSyncExternalStore,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { gsap } from "gsap";
import { motion, useReducedMotion } from "motion/react";
import type { FilmRecord } from "@dearly/shared";
import { privatePhotos, themes } from "./theme";
import { resolve, type Beat } from "./plan";
import { useMusic } from "./audio";
import { entrance, unwrap } from "./timeline";
import { Scene, type Chapter } from "./scenes";
import { FilmMedia } from "./media";
import "./film.css";

function cue(beat: Beat, next?: Beat) {
  if (beat.cue) return beat.cue;
  switch (beat.scene) {
    case "gift":
      return "Tap to unwrap";
    case "birthday":
      return "Read your letter";
    case "letter":
      return next?.photo === undefined ? "Take a moment" : "See the memories";
    case "wish":
      return "Blow out the candle";
    case "seal":
      return "Open invitation";
    case "couple":
      return "Read our invitation";
    case "details":
      return "Replay invitation";
  }
  return next?.photo !== undefined
    ? beat.photo === undefined
      ? "Our story"
      : "Next photo"
    : next?.scene === "wish"
      ? "Make a wish"
      : "Save the date";
}
export type Turn = (
  root: HTMLElement,
  beat: Beat,
) => gsap.core.Timeline | undefined;
export function Presentation({
  ChapterView,
  turn,
  demo,
  record,
  draft = false,
  editorStep,
}: {
  ChapterView: Chapter;
  turn?: Turn;
  demo?: boolean;
  record: FilmRecord;
  draft?: boolean;
  editorStep?: number;
}) {
  const data = useMemo(
    () => ({
      ...record,
      media: draft ? privatePhotos(record) : record.media,
    }),
    [draft, record],
  );
  const beats = useMemo(() => resolve(data), [data]);
  if (!beats.length)
    return <div className="film status">This template is unavailable.</div>;
  return (
    <Player
      demo={demo}
      turn={turn}
      ChapterView={ChapterView}
      data={data}
      beats={beats}
      draft={draft}
      editorStep={editorStep}
    />
  );
}

// Server-rendered artwork can arrive before the interactive scene bundle.
const subscribe = () => () => {};
function Player({
  ChapterView,
  turn,
  demo,
  data,
  beats,
  draft,
  editorStep,
}: {
  ChapterView: Chapter;
  turn?: Turn;
  demo?: boolean;
  data: FilmRecord;
  beats: Beat[];
  draft: boolean;
  editorStep?: number;
}) {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const embedded = editorStep !== undefined;
  const [position, setIndex] = useState(() => {
    if (editorStep === 1)
      return Math.max(0, beats.findIndex(b => ["note", "letter", "invitation", "details"].includes(b.scene)));
    if (editorStep === 2) return Math.max(0, beats.findIndex(b => b.photo === 0));
    return 0;
  });
  const index = Math.min(position, beats.length - 1);
  const [take, setTake] = useState(0);
  const [wished, wish] = useState(false);
  const [opening, open] = useState(false);
  const [paused, pause] = useState(false);
  const [loaded, load] = useState(-1);
  const [hidden, hide] = useState(false);
  const prefersReduced = useReducedMotion();
  const reduced = embedded || prefersReduced;
  const wedding = data.type === "WEDDING";
  const music = useMusic(wedding);
  const detailsIndex = beats.findIndex((b) => b.scene === "details");
  const beat = beats[index]!,
    next = beats[index + 1];
  const gallery = data.settings.autoplay && beat.photo !== undefined && next?.photo !== undefined;
  const stage = useRef<HTMLDivElement>(null);
  const intro = useRef<gsap.core.Timeline | null>(null);
  const transition = useRef<gsap.core.Timeline | null>(null);
  const swipe = useRef<[number, number] | null>(null);
  const [, bg, ink, paper] = themes[data.settings.theme];
  const last = wished || (index === beats.length - 1 && beat.scene !== "wish");
  const theme = {
    "--trim": themes[data.settings.theme].at(-1),
    "--ground": bg,
    "--tone": ink,
    "--stock": paper,
  } as CSSProperties;

  function go(n: number) {
    transition.current?.kill();
    transition.current = null;
    open(false);
    wish(false);
    load(-1);
    setIndex(Math.max(0, Math.min(beats.length - 1, n)));
  }
  function replay() {
    go(0);
    pause(false);
    setTake((v) => v + 1);
    if (music.playing) music.change(true);
  }
  function advance() {
    if (last) {
      replay();
      return;
    }
    if (transition.current) {
      transition.current.progress(1);
      return;
    }
    intro.current?.progress(1);
    const root = stage.current!;
    if (turn) {
      const effect = reduced ? undefined : turn(root, beat);
      if (effect) {
        open(true);
        transition.current = effect.eventCallback("onComplete", () =>
          go(index + 1),
        );
      } else go(index + 1);
      return;
    }
    if (beat.scene === "wish") {
      if (reduced) {
        wish(true);
        return;
      }
      open(true);
      transition.current = gsap
        .timeline({
          onComplete: () => {
            transition.current = null;
            open(false);
            wish(true);
          },
        })
        .to(root.querySelector(".fire"), {
          scaleY: 0.05,
          opacity: 0,
          transformOrigin: "50% 65%",
          duration: 0.34,
        })
        .to(root.querySelector(".cake-object"), {
          scale: 0.92,
          opacity: 0,
          duration: 0.45,
        });
      return;
    }
    if (index === 0 && !reduced) {
      open(true);
      transition.current = unwrap(root, wedding, () => go(1));
    } else go(index + 1);
  }
  useLayoutEffect(() => {
    const root = stage.current!;
    root.scrollTop = 0;
    if (!embedded && (index || take)) root.focus({ preventScroll: true });
    const context = gsap.context(() => {
      if (
        !turn &&
        !reduced &&
        beat.photo === undefined &&
        beat.scene !== "details"
      )
        intro.current = entrance(root, beat, wished).paused(document.hidden);
    }, root);
    return () => {
      intro.current = null;
      context.revert();
      transition.current?.kill();
      transition.current = null;
    };
  }, [beat, index, wished, reduced, take, turn, embedded]);
  useEffect(() => {
    function visibility() {
      hide(document.hidden);
    }
    visibility();
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, []);
  useEffect(() => {
    intro.current?.paused(hidden);
    transition.current?.paused(hidden);
  }, [hidden, beat]);
  const [media] = useState(() => new FilmMedia(embedded));
  const onLoaded = useCallback(() => load(index), [index]);
  useEffect(() => () => media.clear(), [media]);
  useEffect(() => {
    if (embedded || hidden || (beat.photo !== undefined && loaded !== index)) return;
    media.prepare(
      next?.photo === undefined ? undefined : data.media[next.photo]!.url,
    );
  }, [beat, data, hidden, index, loaded, media, next, embedded]);
  useEffect(() => {
    if (!gallery || loaded !== index || paused || hidden || reduced) return;
    const timer = setTimeout(
      () => setIndex(index + 1),
      data.settings.playbackSpeed === "slow"
        ? 8000
        : data.settings.playbackSpeed === "fast"
          ? 3800
          : 5700,
    );
    return () => clearTimeout(timer);
  }, [
    gallery,
    loaded,
    index,
    paused,
    hidden,
    reduced,
    data.settings.playbackSpeed,
  ]);
  return (
    <div
      className={
        "film " +
        (turn ? "edition " + data.templateKey : wedding ? "nuptial" : "party") +
        " " +
        data.settings.theme +
        (last && !draft && !embedded ? " ending" : "") +
        " at-" +
        beat.scene +
        (hidden ? " asleep" : "")
      }
      style={theme}
      data-plain={data.settings.ornaments === false || undefined}
      data-long={
        (data.type === "WEDDING"
          ? data.content.coupleNames.some((n) => n.length > 16)
          : Math.max(
              data.content.senderName.length,
              data.content.recipientName.length,
            ) > 16) || undefined
      }
      aria-busy={!ready}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") advance();
        if (e.key === "ArrowLeft" && index) go(index - 1);
      }}
    >
      <div className="film-tools" inert={!ready}>
        {demo && <Link href={"/templates/" + data.templateKey}>← Back</Link>}
        {draft && (
          <a
            href={
              "/create/" +
              (wedding ? "wedding" : "birthday") +
              "?template=" +
              data.templateKey +
              (data.status === "PUBLISHED" || (ready && location.search === "?edit=1") ? "&id=" + data.id : "")
            }
          >
            ← Editor
          </a>
        )}
        {detailsIndex >= 0 && index !== detailsIndex && (
          <button className={wedding ? undefined : "party-shortcut"} onClick={() => go(detailsIndex)}>
            {wedding ? "Details" : "Party details"}
          </button>
        )}
        <span className="spacer" />
        {!embedded && data.settings.music && (
          <button
            aria-pressed={music.playing}
            onClick={() => music.change(!music.playing)}
          >
            {music.failed ? "Retry sound" : music.playing ? "Mute" : "Sound on"}
          </button>
        )}
        <button onClick={replay} aria-label="Replay">
          ↻
        </button>
      </div>
      <div
        className="film-progress"
        role="img"
        aria-label={"Scene " + beat.chapter + " of " + beats.at(-1)!.chapter}
      >
        {beats.map((b, i) =>
          i === beats.findIndex((x) => x.chapter === b.chapter) ? (
            <span
              key={b.chapter}
              className={b.chapter <= beat.chapter ? "reached" : ""}
            />
          ) : null,
        )}
      </div>
      <div
        inert={!ready}
        ref={stage}
        key={take + "-" + index + "-" + wished}
        tabIndex={-1}
        className="stage"
        aria-label={beat.label}
        role="region"
        onTouchStart={(e) => {
          const p = e.touches[0]!;
          swipe.current = [p.clientX, p.clientY];
        }}
        onTouchEnd={(e) => {
          if (!swipe.current) return;
          const p = e.changedTouches[0]!,
            dx = p.clientX - swipe.current[0];
          if (
            Math.abs(dx) > 65 &&
            Math.abs(dx) > 2 * Math.abs(p.clientY - swipe.current[1])
          ) {
            if (dx < 0) advance();
            else if (index) go(index - 1);
          }
          swipe.current = null;
        }}
      >
        <div className="composition" key={beat.scene}>
          <Scene
            ChapterView={ChapterView}
            record={data}
            beat={beat}
            act={advance}
            wished={wished}
            media={media}
            loaded={onLoaded}
          />
        </div>
      </div>
      {!embedded && !draft && last && (
        <Link
          prefetch={false}
          className="credit"
          href={
            demo
              ? "/create/" +
                data.type.toLowerCase() +
                "?template=" +
                data.templateKey
              : "/#occasions"
          }
        >
          <i>Dearly</i> ·{" "}
          {demo ? "Use this template" : "Create your own celebration"}
        </Link>
      )}
      <div className="film-controls">
        {index > 0 && (
          <button
            className="previous"
            onClick={() => go(index - 1)}
            aria-label="Previous scene"
          >
            ←
          </button>
        )}
        {!ready ? (
          <span role="status">Opening your celebration…</span>
        ) : (
          <motion.button
            className="continue-film"
            whileTap={{ scale: 0.96 }}
            onClick={advance}
          >
            {opening ? "Skip" : wished ? "Replay" : cue(beat, next)}{" "}
            <span aria-hidden="true">→</span>
          </motion.button>
        )}
        {gallery && !reduced && (
          <button
            className="pause"
            onClick={() => pause(!paused)}
            aria-label={paused ? "Resume photos" : "Pause photos"}
          >
            {paused ? "▶" : "Ⅱ"}
          </button>
        )}
      </div>
    </div>
  );
}

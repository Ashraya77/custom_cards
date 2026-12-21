import { useLayoutEffect, useRef, useState } from "react";
import type { Media } from "@dearly/shared";
import type { FilmMedia } from "./media";

export default function Gallery({
  photo,
  wedding,
  number,
  count,
  loaded,
  media,
}: {
  photo: Media;
  wedding: boolean;
  number: number;
  count: number;
  loaded: () => void;
  media: FilmMedia;
}) {
  const [state, set] = useState("loading");
  const mount = useRef<HTMLDivElement>(null);
  const [attempt, retry] = useState(0);
  const { url, altText, width, height } = photo;
  useLayoutEffect(() => {
    const image = media.take(url);
    image.alt = altText ?? "";
    image.width = width;
    image.height = height;
    mount.current!.append(image);
    function finish() {
      if (image.naturalWidth) {
        set("ready");
        loaded();
      } else set("error");
    }
    image.onload = image.onerror = finish;
    if (image.complete)
      queueMicrotask(() => {
        if (image.isConnected) finish();
      });
    return () => {
      image.onload = image.onerror = null;
      image.remove();
      image.removeAttribute("src");
    };
  }, [attempt, media, url, width, height, altText, loaded]);
  return (
    <figure
      className={
        "print " +
        (number % 2 === 0 ? "even" : "odd") +
        (count > 1 ? " stack" : "")
      }
      style={{ "--ratio": photo.width / photo.height } as React.CSSProperties}
    >
      <div className="mount">
        <div ref={mount} className="negative" hidden={state !== "ready"} />
        {state === "loading" && <span role="status">Developing…</span>}
        {state === "error" && (
          <button
            onClick={() => {
              set("loading");
              retry((n) => n + 1);
            }}
          >
            Photo unavailable · Retry
          </button>
        )}
      </div>
      <figcaption>
        {wedding ? "Our story" : "A memory"}{" "}
        <span>
          {String(number).padStart(2, "0")} / {String(count).padStart(2, "0")}
        </span>
      </figcaption>
    </figure>
  );
}

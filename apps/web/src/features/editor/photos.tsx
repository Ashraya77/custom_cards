import { useState, useRef, useEffect, type ChangeEvent } from "react";
import { mediaLimits, uploadSchema, type Media } from "@dearly/shared";
import { motion, AnimatePresence } from "motion/react";
import { editor, reason, type Picture } from "./model";

type Job = {
  key: string;
  file: File;
  src: string;
  progress: number;
  error?: string;
  invalid?: boolean;
};
const formats: string[] = Object.values(mediaLimits.formats);
function upload(path: string, file: File, progress: (n: number) => void) {
  return new Promise<Media>((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open("POST", "/api/editor" + path);
    x.setRequestHeader("X-Dearly", "editor");
    x.responseType = "json";
    x.timeout = 90000;
    x.upload.onprogress = (e) => {
      if (e.lengthComputable) progress(Math.round((e.loaded / e.total) * 100));
    };
    x.onerror = x.ontimeout = () =>
      reject(new Error("Connection interrupted."));
    x.onload = () =>
      x.status === 201
        ? resolve(x.response.data)
        : reject(new Error(x.response?.error?.message || "Upload failed."));
    const data = new FormData();
    data.append("file", file);
    x.send(data);
  });
}
export function Photos({
  id,
  photos,
  change,
  cover,
  pending,
}: {
  id: string;
  cover: boolean;
  photos: Picture[];
  change: (p: Picture[]) => void;
  pending: (value: boolean) => void;
}) {
  const path = "/" + id + "/media";
  const [jobs, setJobs] = useState<Job[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [captions, setCaptions] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const urls = useRef(new Set<string>());
  const picker = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const held = urls.current;
    return () => held.forEach((url) => URL.revokeObjectURL(url));
  }, []);
  const locked = busy || Object.keys(captions).length > 0;
  function release(j: Job) {
    URL.revokeObjectURL(j.src);
    urls.current.delete(j.src);
  }
  async function send(queue: Job[], others: Job[]) {
    setBusy(true);
    pending(true);
    setError("");
    setNotice("");
    const failed = [...others];
    let list = photos;
    for (const j of queue) {
      function update(patch: Partial<Job>) {
        setJobs((old) =>
          old.map((a) => (a.key === j.key ? { ...a, ...patch } : a)),
        );
      }
      if (j.invalid) {
        failed.push(j);
        continue;
      }
      update({ progress: 0, error: undefined });
      try {
        const m = await upload(path, j.file, (n) => update({ progress: n }));
        list = [...list, { ...m, url: "/api/editor" + path + "/" + m.id }];
        change(list);
        setNotice(list.length + (list.length === 1 ? " photo ready" : " photos ready"));
        release(j);
        setJobs((old) => old.filter((a) => a.key !== j.key));
      } catch (e) {
        failed.push(j);
        update({ error: (e as Error).message });
      }
    }
    setBusy(false);
    pending(failed.length > 0 || Object.keys(captions).length > 0);
  }
  function choose(files: FileList | null) {
    if (!files?.length || locked) return;
    const remaining = mediaLimits.count - photos.length - jobs.length;
    if (files.length > remaining) {
      setError("Choose up to " + remaining + " more photos.");
      return;
    }
    const queue = Array.from(files, (file) => {
      const error = !formats.includes(file.type)
        ? "Choose JPEG, PNG or WebP."
        : file.size > mediaLimits.bytes
          ? "Choose a photo under 10 MB."
          : "";
      const src = error ? "" : URL.createObjectURL(file);
      if (src) urls.current.add(src);
      return {
        key: crypto.randomUUID(),
        src,
        file,
        progress: 0,
        error,
        invalid: !!error,
      };
    });
    setJobs([...jobs, ...queue]);
    void send(queue, jobs);
  }
  async function action(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    pending(true);
    try {
      await fn();
    } catch (e) {
      setError(reason(e));
    } finally {
      setBusy(false);
      pending(jobs.length > 0 || Object.keys(captions).length > 0);
    }
  }
  function move(i: number, d: number) {
    const next = photos.slice();
    const [item] = next.splice(i, 1);
    next.splice(i + d, 0, item!);
    void action(async () => {
      await editor(path + "/reorder", "PATCH", {
        mediaIds: next.map((p) => p.id),
      });
      change(next);
      setNotice("Photo moved to position " + (i + d + 1));
    });
  }
  async function caption(p: Picture) {
    const altText = captions[p.id]?.trim() || undefined;
    if (!uploadSchema.safeParse({ altText }).success) {
      setError("Keep descriptions under 300 characters.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await editor(path + "/" + p.id, "PATCH", { altText });
      change(
        photos.map((a) => (a === p ? { ...a, altText: altText ?? null } : a)),
      );
      const rest = { ...captions };
      delete rest[p.id];
      setCaptions(rest);
      pending(jobs.length > 0 || Object.keys(rest).length > 0);
    } catch (e) {
      setError(reason(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <input
        hidden
        multiple
        type="file"
        ref={picker}
        accept={formats.join(",")}
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          choose(e.target.files);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        className="drop"
        disabled={locked || photos.length + jobs.length >= mediaLimits.count}
        onClick={() => picker.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          choose(e.dataTransfer.files);
        }}
      >
        {busy ? "Saving photos…" : "＋ Add photos"}
        <span>JPEG, PNG or WebP · 10 MB each · {photos.length}/10</span>
      </button>
      {error && <p role="alert">{error}</p>}
      <div aria-live="polite" className="photo-status">
        {notice}
      </div>
      <AnimatePresence initial={false}>
        {photos.map((p, i) => (
          <motion.div
            className="memory"
            key={p.id}
            layout
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div
              className="thumb"
              style={{ backgroundImage: "url(" + p.url + "?size=mobile)" }}
            />
            <div>
              <div className="tools">
                <b>{cover && i === 0 ? "Cover" : i + 1}</b>
                <button
                  type="button"
                  aria-label={"Move photo " + (i + 1) + " up"}
                  disabled={locked || i === 0}
                  onClick={() => move(i, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  aria-label={"Move photo " + (i + 1) + " down"}
                  disabled={locked || i === photos.length - 1}
                  onClick={() => move(i, 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  disabled={locked}
                  onClick={() =>
                    action(async () => {
                      await editor(path + "/" + p.id, "DELETE");
                      change(photos.filter((a) => a !== p));
                    })
                  }
                >
                  Remove
                </button>
              </div>
              <input
                aria-label={"Photo " + (i + 1) + " alt text"}
                disabled={busy}
                placeholder="Alt text (optional)"
                value={captions[p.id] ?? p.altText ?? ""}
                onChange={(e) => {
                  pending(true);
                  setCaptions({ ...captions, [p.id]: e.target.value });
                }}
              />
              {p.id in captions && (
                <button
                  type="button"
                  disabled={busy}
                  className="link"
                  onClick={() => caption(p)}
                >
                  Save description
                </button>
              )}
            </div>
          </motion.div>
        ))}
        {jobs.map((j) => (
          <motion.div
            className="memory"
            key={j.key}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div
              className="thumb"
              style={{
                backgroundImage: j.src ? "url(" + j.src + ")" : undefined,
              }}
            />
            <div>
              {j.file.name}
              {j.error ? (
                <>
                  <p role="alert">{j.error}</p>
                  {!j.invalid && (
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() =>
                        send(
                          [j],
                          jobs.filter((a) => a !== j),
                        )
                      }
                    >
                      Retry
                    </button>
                  )}{" "}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      release(j);
                      setJobs(jobs.filter((a) => a !== j));
                      pending(jobs.length > 1 || locked);
                    }}
                  >
                    Remove
                  </button>
                </>
              ) : (
                <>
                  <progress aria-label="Uploading photo" value={j.progress} max={100} />
                  {j.progress === 100 ? "Preparing photo…" : j.progress + "%"}
                </>
              )}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </>
  );
}

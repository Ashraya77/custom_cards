"use client";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useRef, useState, useDeferredValue } from "react";
import type { FilmRecord, Template } from "@dearly/shared";
import { Presentation } from "../film/presentation";
import { documentFor, type Fields, type Picture } from "./model";
import "./story.css";

type Props = { template: Template; fields: Fields; photos: Picture[]; step: number };

function proof({ template, fields: f, photos }: Props): FilmRecord | undefined {
  // Placeholders never enter a draft. Omit dates until the creator supplies them.
  const text = (value: string, fallback: string) => value.trim() || fallback;
  const parsed = documentFor(template, {
    ...f,
    first: text(f.first, "First name"),
    second: text(f.second, "Second name"),
    senderName: text(f.senderName, "Your name"),
    recipientName: text(f.recipientName, "Someone special"),
    message: text(f.message, "Your message will appear here."),
    venue: text(f.venue, "Your venue"),
    eventDate: f.eventDate || "2000-01-01",
    weddingDate: f.weddingDate || "2000-01-01",
    time: f.time || "00:00",
  });
  if (!parsed.success) return;
  const { content } = parsed.data;
  if ("weddingDate" in content) content.weddingDate = f.weddingDate;
  if ("eventDate" in content) content.eventDate = f.eventDate;
  if ("time" in content) content.time = f.time;
  return { ...parsed.data, status: "DRAFT", slug: null, media: photos };
}

// A same-origin blank frame gives the real player its own phone-sized viewport.
// Render into it directly, without loading a second app or sending drafts over the network.
function Phone(props: Props) {
  const [doc, mount] = useState<Document>();
  const attach = useCallback((frame: HTMLIFrameElement | null) => {
    if (frame?.contentDocument) mount(frame.contentDocument);
  }, []);
  const data = useDeferredValue(props);
  const record = proof(data);
  useEffect(() => {
    if (!doc) return;
    const seen = new WeakSet<Element>();
    function styles() {
      for (const node of document.querySelectorAll('link[rel="stylesheet"], style')) {
        if (seen.has(node)) continue;
        seen.add(node);
        doc!.head.append(node.cloneNode(true));
      }
    }
    styles();
    const observer = new MutationObserver(styles);
    observer.observe(document.head, { childList: true });
    return () => observer.disconnect();
  }, [doc]);
  return (
    <>
      <iframe className="phone" title="Celebration preview"
        ref={attach} />
      {doc && createPortal(
        record
          ? <Presentation key={data.step + "-" + data.photos.length} record={record} editorStep={data.step} />
          : <p role="status">Check your details to see the preview.</p>,
        doc.body,
      )}
    </>
  );
}

export function LivePreview(props: Props) {
  const [desktop, show] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, toggle] = useState(false);
  useEffect(() => {
    const query = matchMedia("(min-width: 801px)");
    function resize() {
      if (query.matches) dialog.current?.close();
      show(query.matches);
    }
    resize();
    query.addEventListener("change", resize);
    return () => query.removeEventListener("change", resize);
  }, []);
  return (
    <>
      <aside>
        <small>Live preview</small>
        {desktop && <Phone {...props} />}
        <p>{props.template.name}</p>
      </aside>
      <button className="quick-preview" type="button" onClick={() => {
        toggle(true);
        dialog.current?.showModal();
      }}>Preview</button>
      <dialog ref={dialog} className="preview-dialog" aria-label="Preview" onClose={() => toggle(false)}>
        <button type="button" onClick={() => dialog.current?.close()}>← Back to editing</button>
        {open && <Phone {...props} />}
      </dialog>
    </>
  );
}

import { privatePhotos } from "../film/theme";
import { useState, useRef, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import type { Celebration, Template } from "@dearly/shared";
import {
  editor,
  documentFor,
  values,
  reason,
  type Fields,
  type Picture,
} from "./model";

export function useDraft(template: Template, requested?: string) {
  const wedding = template.type === "WEDDING";
  const key = "dearly:" + (requested ?? template.id);
  const form = useForm<Fields>({
    defaultValues: {
      ...values(wedding),
      theme: template.customization.themes[0],
    },
  });
  const { reset, subscribe, getValues } = form;
  const [step, setStep] = useState(0);
  const [photos, setPhotos] = useState<Picture[]>([]);
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState("On this device");
  const [published, setPublished] = useState<Celebration>();
  const [live, setLive] = useState<string | null>(null);
  const [customSlug, setCustomSlug] = useState<string>();
  // Keep the choice through preview and reload, without reserving it in the DB.
  const choice = useRef<string | undefined>(undefined);
  const [uploading, setUploading] = useState(false);
  const id = useRef("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const chain = useRef(Promise.resolve(true));
  const last = useRef("");
  const version = useRef(0);
  const current = useRef(0);
  const dirty = useRef(false);
  const unsaved = useRef(false);
  function checkpoint() {
    sessionStorage.setItem(
      key,
      JSON.stringify({
        step: current.current,
        fields: dirty.current ? getValues() : undefined,
        id: id.current,
        uploads: unsaved.current,
        customSlug: choice.current,
      }),
    );
  }
  function chooseSlug(value: string | undefined) {
    choice.current = value;
    setCustomSlug(value);
    checkpoint();
  }
  function go(n: number) {
    current.current = n;
    setStep(n);
    checkpoint();
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  const finish = useCallback(
    (c: Celebration) => {
      setPublished(c);
      localStorage.setItem("published:" + c.id, c.templateKey);
      localStorage.removeItem("recovered:" + c.id);
      sessionStorage.removeItem(key);
      if (localStorage.getItem(key) === c.id) localStorage.removeItem(key);
    },
    [key],
  );
  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const saved = JSON.parse(sessionStorage.getItem(key) || "{}");
        if (saved.fields) saved.fields = { ...values(wedding), ...saved.fields };
        const pointer = requested || saved.id || localStorage.getItem(key);
        const record = pointer
          ? await editor<Celebration>("/" + pointer)
          : undefined;
        if (!active) return;
        if (record?.status === "PUBLISHED" && !requested) {
          finish(record);
          setReady(true);
          return;
        }
        if (record) {
          if (record.templateKey !== template.id) throw new Error();
          id.current = record.id;
          setLive(record.slug);
          choice.current = saved.customSlug;
          setCustomSlug(saved.customSlug);
          setPhotos(privatePhotos(record));
          const initial = values(wedding, record);
          last.current = JSON.stringify(initial);
          reset(saved.fields ?? initial);
          setState("Saved");
        } else if (saved.fields) reset(saved.fields);
        dirty.current = !!saved.fields;
        if (saved.fields) setState("On this device");
        current.current = saved.step ?? (requested ? 4 : 0);
        setStep(current.current);
        setProblem(
          saved.uploads
            ? "Some photo changes may not have finished. Check your photos before publishing."
            : "",
        );
        setReady(true);
      } catch (e) {
        if (active)
          setProblem(
            reason(e) + " Reopen this page to retry, or start a new draft.",
          );
      }
    }
    void restore();
    return () => {
      active = false;
    };
  }, [attempt, finish, key, reset, template.id, wedding, requested]);

  function save() {
    clearTimeout(timer.current);
    const snapshot = getValues();
    const stamp = JSON.stringify(snapshot);
    const rev = version.current;
    const parsed = documentFor(template, snapshot);
    if (!parsed.success) {
      setState("On this device");
      return Promise.resolve(false);
    }
    setState("Saving…");
    chain.current = chain.current.then(async () => {
      try {
        if (last.current !== stamp) {
          const data = parsed.data;
          if (!id.current) {
            const c = await editor<Celebration>("", "POST", data);
            id.current = c.id;
            localStorage.setItem(key, c.id);
          } else
            await editor("/" + id.current, "PATCH", {
              content: data.content,
              settings: {
                theme: data.settings.theme,
                music: data.settings.music,
                autoplay: data.settings.autoplay,
                ornaments: data.settings.ornaments,
              },
            });
          last.current = stamp;
        }
        if (rev === version.current) {
          dirty.current = false;
          setState("Saved");
        }
        checkpoint();
        return rev === version.current;
      } catch (e) {
        last.current = "";
        if (rev === version.current) setState("Save failed · " + reason(e));
        return false;
      }
    });
    return chain.current;
  }

  useEffect(() => {
    if (!ready || published) return;
    const unsubscribe = subscribe({
      formState: { values: true },
      callback: () => {
        dirty.current = true;
        version.current++;
        checkpoint();
        clearTimeout(timer.current);
        if (documentFor(template, getValues()).success) {
          setState("Saving…");
          timer.current = setTimeout(save, 650);
        } else setState("On this device");
      },
    });
    if (dirty.current) timer.current = setTimeout(save, 650);
    function guard(e: BeforeUnloadEvent) {
      if (unsaved.current || dirty.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", guard);
    return () => {
      clearTimeout(timer.current);
      unsubscribe();
      window.removeEventListener("beforeunload", guard);
    };
    // The subscription reads the latest form and draft through stable refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, published, subscribe, template]);
  function pending(value: boolean) {
    unsaved.current = value;
    setUploading(value);
    checkpoint();
  }
  function restart() {
    if (!confirm("Start fresh? The previous draft will no longer reopen here."))
      return;
    sessionStorage.removeItem(key);
    localStorage.removeItem(key);
    location.assign(location.pathname + "?template=" + template.id);
  }
  return {
    form,
    step,
    go,
    id,
    state,
    ready,
    problem,
    setProblem,
    save,
    photos,
    setPhotos,
    pending,
    uploading,
    live,
    customSlug,
    chooseSlug,
    published,
    finish,
    restart,
    retry: () => setAttempt((v) => v + 1),
  };
}

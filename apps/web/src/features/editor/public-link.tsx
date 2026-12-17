import { useEffect, useState } from "react";
import {
  celebrationUrl,
  normalizeSlug,
  slugSchema,
  type Availability,
} from "@dearly/shared";
import { Heart } from "../../components/ui";
import { editor, reason } from "./model";

const origin = process.env.WEB_ORIGIN!;
type Result = { slug: string; attempt: number } & (Availability | { error: string });

export function useAvailability(value: string, active: boolean) {
  const slug = normalizeSlug(value);
  const parsed = slugSchema.safeParse(slug);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result>();
  const candidate = active && parsed.success ? slug : undefined;
  useEffect(() => {
    if (!candidate) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const request = { slug: candidate, attempt };
      try {
        const data = await editor<Availability>("/availability", "POST",
          { slug: candidate },
          AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
        );
        if (!controller.signal.aborted) setResult({ ...request, ...data });
      } catch (error) {
        if (!controller.signal.aborted) setResult({ ...request, error: reason(error) });
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [candidate, attempt]);

  const current = result?.slug === candidate && result?.attempt === attempt ? result : undefined;
  const invalid = parsed.error?.issues[0]?.message;
  const error = current && "error" in current ? current.error : undefined;
  const available = current && "available" in current ? current.available : undefined;
  const alternative = current && "alternative" in current ? current.alternative : undefined;
  const message = invalid ?? error ?? (available === undefined
    ? "Checking availability…"
    : available ? "Available" : "This link is taken.");
  return {
    slug, message, available, alternative, invalid, error,
    retry: () => setAttempt((n) => n + 1),
  };
}

export function PublicLink({ live, value, custom, choose, check }: {
  live: string | null;
  value: string;
  custom: boolean;
  choose: (value?: string) => void;
  check: ReturnType<typeof useAvailability>;
}) {
  if (live) return (
    <section className="public-link">
      <b>Published link</b>
      <p className="link-preview">{celebrationUrl(origin, live)}</p>
      <p>Your link stays the same when you edit this celebration.</p>
    </section>
  );
  const { slug, message, available, alternative, invalid, error } = check;
  return (
    <section className="public-link" aria-labelledby="link-heading">
      <h2 id="link-heading"><Heart /> A little link, <i>a lot of love.</i></h2>
      <div className="link-label">
        <label htmlFor="slug">Personalize your link</label>
        {custom && <button type="button" className="link" onClick={() => choose()}>Use suggestion</button>}
      </div>
      <div className="link-field">
        <span>{new URL(origin).host}/</span>
        <input
          id="slug" name="slug" autoCapitalize="none" autoComplete="off"
          spellCheck={false} value={value}
          aria-describedby="link-feedback link-preview link-privacy"
          aria-invalid={!!invalid || available === false}
          onChange={(event) => choose(event.target.value)}
          onBlur={() => { if (custom && slug !== value) choose(slug); }}
        />
      </div>
      <div id="link-feedback" role="status" data-state={
        invalid || error || available === false ? "problem" : available ? "available" : "checking"
      }>
        {available && <span aria-hidden="true">✓ </span>}{message}
        {error && <> <button type="button" className="link" onClick={check.retry}>Retry</button></>}
        {alternative && <> <button type="button" className="link" onClick={() => choose(alternative)}>Use {alternative}</button></>}
      </div>
      <p id="link-preview" className="link-preview">{!invalid && celebrationUrl(origin, slug)}</p>
      <p id="link-privacy">Your link is permanent once published. Anyone with it can view your celebration. Names can make a link easier to guess.</p>
    </section>
  );
}

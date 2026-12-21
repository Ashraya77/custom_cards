import {
  createSchema,
  type Settings,
  type Template,
  type Celebration,
  type Media,
} from "@dearly/shared";

export type Fields = {
  mode: "SURPRISE" | "INVITATION";
  eventDate: string;
  recipientName: string;
  senderName: string;
  date: string;
  first: string;
  second: string;
  weddingDate: string;
  time: string;
  timezone: string;
  venue: string;
  directionsUrl: string;
  story: string;
  ornaments: boolean;
  message: string;
  closingMessage: string;
  theme: Settings["theme"];
  music: boolean;
  autoplay: boolean;
};
export type Picture = Media;
export function values(wedding: boolean, c?: Celebration): Fields {
  const b = c?.type === "BIRTHDAY" ? c.content : null;
  const w = c?.type === "WEDDING" ? c.content : null;
  const party = b?.mode === "INVITATION" ? b : null;
  const event = w ?? party;
  return {
    mode: b?.mode ?? "SURPRISE",
    eventDate: party?.eventDate ?? "",
    recipientName: b?.recipientName ?? "",
    senderName: b?.senderName ?? "",
    date: b?.date ?? "",
    first: w?.coupleNames[0] ?? "",
    second: w?.coupleNames[1] ?? "",
    weddingDate: w?.weddingDate ?? "",
    time: event?.time ?? "",
    timezone: event?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
    venue: event?.venue ?? "",
    directionsUrl: event?.directionsUrl ?? "",
    story: w?.story ?? "",
    ornaments: c?.settings.ornaments ?? true,
    message: b?.message ?? w?.invitationMessage ?? "",
    closingMessage: b?.closingMessage ?? "",
    theme: c?.settings.theme ?? (wedding ? "ivory" : "rose"),
    music: c?.settings.music ?? false,
    autoplay: c?.settings.autoplay ?? false,
  };
}
export function documentFor(t: Template, f: Fields) {
  const wedding = t.type === "WEDDING";
  const event = {
    time: f.time,
    timezone: f.timezone,
    venue: f.venue,
    directionsUrl: f.directionsUrl?.trim() || undefined,
  };
  return createSchema.safeParse({
    type: t.type,
    templateKey: t.id,
    title: t.name,
    settings: {
      theme: f.theme,
      music: f.music,
      autoplay: f.autoplay,
      ...("ornaments" in t.customization ? { ornaments: f.ornaments } : {}),
    },
    content: wedding
      ? {
          coupleNames: [f.first, f.second],
          weddingDate: f.weddingDate,
          ...event,
          invitationMessage: f.message,
          story:
            "story" in t.customization
              ? f.story?.trim() || undefined
              : undefined,
        }
      : {
          recipientName: f.recipientName,
          senderName: f.senderName,
          message: f.message,
          ...(f.mode === "INVITATION"
            ? { mode: f.mode, eventDate: f.eventDate, ...event }
            : { mode: "SURPRISE", date: f.date || undefined }),
          closingMessage: f.closingMessage?.trim() || undefined,
        },
  });
}
export class RequestError extends Error {
  readonly status: number;
  readonly code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
export async function editor<T>(
  path: string,
  method = "GET",
  body?: object,
  signal?: AbortSignal,
): Promise<T> {
  const r = await fetch("/api/editor" + path, {
    method,
    cache: "no-store",
    headers: { "X-Dearly": "editor", "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: signal ?? AbortSignal.timeout(30000),
  });
  const result = await r.json();
  if (!r.ok)
    throw new RequestError(r.status, result.error?.message || "Request failed", result.error?.code);
  return result.data;
}
export function reason(e: unknown) {
  if (e instanceof RequestError && e.status === 401 && e.code !== "INVALID_CODE")
    return "Open My celebrations to recover access, or try your original browser.";
  return e instanceof RequestError
    ? e.message
    : "Connection interrupted. Please retry.";
}

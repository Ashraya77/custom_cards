import { NextRequest, NextResponse } from "next/server";
import { idSchema, tokenSchema, type CreatedCelebration } from "@dearly/shared";

const headers = { "Cache-Control": "private, no-store" };
function fail(status: number, message: string) {
  return NextResponse.json({ error: { message } }, { status, headers });
}
async function proxy(
  req: NextRequest,
  ctx: RouteContext<"/api/editor/[[...path]]">,
) {
  const parts = (await ctx.params).path ?? [];
  const [id, operation, key] = parts;
  const method = req.method;
  if (
    method !== "GET" &&
    (req.headers.get("origin") !== process.env.WEB_ORIGIN ||
      req.headers.get("x-dearly") !== "editor")
  )
    return fail(403, "Open the editor at " + process.env.WEB_ORIGIN);
  const valid = (value?: string) => idSchema.safeParse(value).success;
  const create = !parts.length && method === "POST";
  const recover = parts.length === 1 && id === "recover" && method === "POST";
  const check = parts.length === 1 && id === "availability" && method === "POST";
  const photo = method === "GET" && operation === "media" && valid(key);
  const allowed =
    parts.length <= 3 &&
    valid(id) &&
    ((parts.length === 1 && ["GET", "PATCH", "DELETE"].includes(method)) ||
      (parts.length === 2 &&
        method === "POST" &&
        ["media", "publish"].includes(operation!)) ||
      (parts.length === 2 && operation === "recovery" && ["POST", "DELETE"].includes(method)) ||
      (operation === "media" &&
        (photo ||
          (method === "PATCH" && (key === "reorder" || valid(key))) ||
          (method === "DELETE" && valid(key)))));
  if (!create && !recover && !check && !allowed) return fail(404, "Unknown editor request");
  const auth = tokenSchema.safeParse(req.cookies.get("dearly-" + id)?.value);
  if (allowed && !auth.success)
    return fail(401, "Open My celebrations to recover access, or try your original browser.");
  const path = recover ? "recover" : check ? "links/availability"
    : photo ? "media/" + key : "celebrations/" + parts.join("/");
  const upstream = new Headers();
  const ip = req.headers.get("x-dearly-ip");
  if (process.env.INTERNAL_API_ORIGIN && ip)
    upstream.set("X-Forwarded-For", ip);
  if (Number(req.headers.get("content-length")) > 11 * 1024 * 1024)
    return fail(413, "Upload too large");
  if (allowed) upstream.set("Authorization", "Bearer " + auth.data);
  const type = req.headers.get("content-type");
  if (type) upstream.set("content-type", type);
  try {
    const options: RequestInit & { duplex: string } = {
      method,
      headers: upstream,
      body: req.body,
      duplex: "half",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(60000),
    };
    const response = await fetch(
      (process.env.INTERNAL_API_ORIGIN || process.env.API_ORIGIN) +
        "/api/v1/" +
        path +
        (photo && req.nextUrl.searchParams.get("size") === "mobile"
          ? "?size=mobile"
          : ""),
      options,
    );
    if (photo && response.ok)
      return new Response(response.body, {
        headers: { ...headers, "Content-Type": "image/webp" },
      });
    const result = await response.json();
    if ((create || recover) && response.ok) {
      const { editToken, ...record } = result.data as CreatedCelebration;
      const out = NextResponse.json({ data: record }, { status: response.status, headers });
      out.cookies.set(
        "dearly-" + idSchema.parse(record.id),
        tokenSchema.parse(editToken),
        {
          httpOnly: true,
          sameSite: "strict",
          secure: process.env.WEB_ORIGIN!.startsWith("https:"),
          path: "/api/editor",
          maxAge: 60 * 60 * 24 * 30,
        },
      );
      return out;
    }
    const out = NextResponse.json(result, { status: response.status, headers });
    if (method === "DELETE" && parts.length === 1 && response.ok)
      out.cookies.set("dearly-" + id, "", {
        path: "/api/editor",
        maxAge: 0,
        httpOnly: true,
      });
    return out;
  } catch {
    return fail(
      503,
      "Could not reach Dearly. Check your connection and retry.",
    );
  }
}
export { proxy as GET, proxy as POST, proxy as PATCH, proxy as DELETE };

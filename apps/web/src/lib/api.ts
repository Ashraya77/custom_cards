import { headers as incoming } from "next/headers";
import {
  healthSchema,
  idSchema,
  lookupSlugSchema,
  createSchema,
  updateSchema,
  reorderSchema,
  uploadSchema,
  type ApiResponse,
  type Celebration,
  type FilmRecord,
  type CreatedCelebration,
  type CreateCelebration,
  type UpdateCelebration,
  type Template,
  type Media,
  type ReorderMedia,
  type UploadFields,
} from "@dearly/shared";

export class APIError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
const base = `${process.env.INTERNAL_API_ORIGIN || process.env.API_ORIGIN}/api/v1`;

async function request<T>(
  path: string,
  method = "GET",
  token?: string,
  body?: object,
): Promise<T> {
  const headers = new Headers();
  if (process.env.INTERNAL_API_ORIGIN) {
    const ip = (await incoming()).get("x-dearly-ip");
    if (ip) headers.set("X-Forwarded-For", ip);
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (body && !(body instanceof FormData))
    headers.set("Content-Type", "application/json");
  const response = await fetch(base + path, {
    method,
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(path === "/health" ? 3000 : 30000),
    body: body instanceof FormData ? body : JSON.stringify(body),
  });
  const result: ApiResponse<T> = await response.json();
  if ("error" in result)
    throw new APIError(response.status, result.error.message);
  if (!response.ok) throw new Error("API request failed");
  return result.data;
}

const draft = (id: string) => "/celebrations/" + idSchema.parse(id);

export const api = {
  health: async () => healthSchema.parse(await request("/health")),
  templates: () => request<Template[]>("/templates"),
  create: (data: CreateCelebration) =>
    request<CreatedCelebration>(
      "/celebrations",
      "POST",
      undefined,
      createSchema.parse(data),
    ),
  get: (id: string, token: string) =>
    request<Celebration>(draft(id), "GET", token),
  update: (id: string, token: string, data: UpdateCelebration) =>
    request<Celebration>(draft(id), "PATCH", token, updateSchema.parse(data)),
  delete: (id: string, token: string) =>
    request<null>(draft(id), "DELETE", token),
  publish: (id: string, token: string, slug?: string) =>
    request<Celebration>(draft(id) + "/publish", "POST", token, { slug }),
  published: (slug: string) =>
    request<FilmRecord>("/public/celebrations/" + lookupSlugSchema.parse(slug)),
  upload(id: string, token: string, file: File, fields: UploadFields = {}) {
    const form = new FormData();
    form.set("file", file);
    const { altText } = uploadSchema.parse(fields);
    if (altText) form.set("altText", altText);
    return request<Media>(draft(id) + "/media", "POST", token, form);
  },
  reorder: (id: string, token: string, order: ReorderMedia) =>
    request<Media[]>(
      draft(id) + "/media/reorder",
      "PATCH",
      token,
      reorderSchema.parse(order),
    ),
  deleteMedia: (id: string, token: string, mediaId: string) =>
    request<null>(
      draft(id) + "/media/" + idSchema.parse(mediaId),
      "DELETE",
      token,
    ),
};

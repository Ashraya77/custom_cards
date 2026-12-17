import type { ErrorRequestHandler, Response } from "express";
import { MulterError } from "multer";
import { ZodError } from "zod";
import type { ApiResponse } from "@dearly/shared";
import { log } from "../lib/log.js";

export class ApiFailure extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

export function missing() {
  return new ApiFailure(404, "NOT_FOUND", "Resource not found");
}

export function send<T>(res: Response, data: T, status = 200) {
  res.status(status).json({ data } satisfies ApiResponse<T>);
}

export const handleError: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  let failure: ApiFailure;
  let fields: string[] | undefined;
  if (err instanceof ApiFailure) {
    failure = err;
  } else if (err instanceof ZodError) {
    fields = err.issues.map((i) => i.path.join(".") || "body");
    failure = new ApiFailure(400, "VALIDATION_ERROR", "Invalid request fields");
  } else if (err instanceof MulterError) {
    failure = err.code === "LIMIT_FILE_SIZE"
      ? new ApiFailure(413, "FILE_TOO_LARGE", "Maximum photo size is 10 MB")
      : new ApiFailure(400, "INVALID_UPLOAD", "Expected one photo and optional altText");
  } else if (err.status === 413) {
    failure = new ApiFailure(413, "BODY_TOO_LARGE", "Request too large");
  } else if ([400, 415].includes(err.status) || err instanceof URIError) {
    failure = new ApiFailure(err.status === 415 ? 415 : 400, "INVALID_BODY", "Invalid request");
  } else {
    log.error({ requestId: res.locals.requestId, kind: err.name }, "Request failed");
    failure = new ApiFailure(500, "INTERNAL_ERROR", "Something went wrong");
  }
  if (failure.status === 401) res.set("WWW-Authenticate", "Bearer");
  res.status(failure.status).json({
    error: { code: failure.code, message: failure.message, fields },
  } satisfies ApiResponse<never>);
};

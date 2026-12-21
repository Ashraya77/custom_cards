import { Router, type RequestHandler } from "express";
import multer, { MulterError } from "multer";
import {
  idSchema,
  mediaLimits,
  reorderSchema,
  uploadSchema,
} from "@dearly/shared";
import { ApiFailure, send } from "../../middleware/errors.js";
import * as media from "./service.js";

const parse = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: mediaLimits.bytes + 1,
    files: 1,
    fields: 1,
    parts: 3,
    fieldSize: 2048,
  },
}).single("file");
const photo: RequestHandler = (req, res, next) => {
  parse(req, res, (error) => {
    if (error && !(error instanceof MulterError)) {
      return next(
        new ApiFailure(400, "INVALID_UPLOAD", "Malformed multipart request"),
      );
    }
    if (req.file && req.file.size > mediaLimits.bytes)
      return next(new MulterError("LIMIT_FILE_SIZE"));
    next(error);
  });
};

export const mediaRoutes = Router();
let active = 0;
const capacity: RequestHandler = (_req, res, next) => {
  if (active >= 12)
    return next(
      new ApiFailure(503, "BUSY", "Uploads are busy. Please retry shortly."),
    );
  active++;
  res.once("close", () => {
    active--;
  });
  next();
};
mediaRoutes.post("/", capacity, photo, async (req, res) => {
  send(
    res,
    await media.upload(res.locals.owner, req.file, uploadSchema.parse(req.body)),
    201,
  );
});
mediaRoutes.patch("/reorder", async (req, res) => {
  const { mediaIds } = reorderSchema.parse(req.body);
  send(res, await media.reorder(res.locals.owner, mediaIds));
});
mediaRoutes.patch("/:mediaId", async (req, res) => {
  const { altText } = uploadSchema.parse(req.body);
  send(
    res,
    await media.caption(
      res.locals.owner,
      idSchema.parse(req.params.mediaId),
      altText,
    ),
  );
});
mediaRoutes.delete("/:mediaId", async (req, res) => {
  await media.remove(res.locals.owner, idSchema.parse(req.params.mediaId));
  send(res, null);
});

export const deliver: RequestHandler = async (req, res) => {
  const data = await media.read(
    idSchema.parse(req.params.mediaId),
    req.headers.authorization,
    req.query.size === "mobile",
  );
  res.type("image/webp").send(data);
};

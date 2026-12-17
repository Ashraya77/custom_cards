import { templates } from "@dearly/shared";
import type { RequestHandler } from "express";
import { send } from "../../middleware/errors.js";

export const listTemplates: RequestHandler = (_req, res) => send(res, templates);

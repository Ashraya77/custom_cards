import { z } from "zod";

// Configure Zod before any shared module constructs an object schema.
// Its code-generation probe otherwise violates the browser's strict CSP.
if ("document" in globalThis) z.config({ jitless: true });

export { z };

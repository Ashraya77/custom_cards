# Dearly

Dearly creates birthday surprises, birthday invitations and wedding invitations. Visit `/templates` to choose a sample, then use the five-step editor. The desktop editor and mobile Preview render the actual design in a separate viewport. Review opens the same full-screen player guests use.

## The collection

Browse all eight designs at `/templates`. Select a cover to play the sample. Each full demo uses a sample record in the production scene player and writes nothing to the API. Replace KEY in `/templates/KEY/play` or `/create/birthday?template=KEY` with the registry ID. Use `/create/wedding` for wedding designs.

[Desktop gallery](docs/collection/desktop.jpg) · [Phone gallery](docs/collection/mobile.jpg)

| Design | Key | Creator choices |
| --- | --- | --- |
| A Birthday to Remember | `birthday-cinematic` | Rose Memories (default) and five other original palettes |
| Forever Begins | `wedding-elegance` | Timeless Ivory (default) and five other original palettes |
| [The Memory Book](docs/collection/birthday-memory-book.jpg) | `birthday-memory-book` | Sunflower, Pressed Fern |
| [A Film About You](docs/collection/birthday-film.jpg) | `birthday-film` | Amber Reel, Silver Screen |
| [Birthday Bash](docs/collection/birthday-bash.jpg) | `birthday-bash` | Cherry Pop, Grape Soda |
| [Sacred Beginnings](docs/collection/wedding-sacred.jpg) | `wedding-sacred` | Vermilion, Deep Maroon, optional lotus and mandala motifs |
| [In Bloom](docs/collection/wedding-bloom.jpg) | `wedding-bloom` | Wild Sage, Peony |
| [The Wedding Edit](docs/collection/wedding-editorial.jpg) | `wedding-editorial` | Porcelain, Champagne, optional story |

The shared registry feeds the API, validates each occasion and palette, and drives the editor. The six additional designs load from `apps/web/src/features/film/editions` via the lazy registry in `presentation.tsx`. Each edition supplies artwork, scene components, typography and transitions. The player manages navigation, gallery buffering, audio, visibility, reduced motion and cleanup. Gallery covers in `apps/web/public/covers` are captures of the demo openings. Refresh them after changing cover artwork. Capture the stage without the player controls at 390 × 816 with reduced motion enabled.

## Creating and sharing

- Start at `/create/birthday?template=birthday-cinematic` or `/create/wedding?template=wedding-elegance` on the configured `WEB_ORIGIN`. The editor checks the live API registry.
- Choose Birthday Surprise or Birthday Invitation in Details. Any of the four birthday designs works for both. Invitations use the host's name, party date, time, venue and an optional directions link. Confirm the suggested timezone matches the venue.
- Enter the required details and a message. After 650 ms without a change the editor creates a valid draft. Later writes run in order. Continuing waits for a successful save. Reload in the same tab to resume the current step.
- Add up to ten photos. Each upload shows browser transfer progress followed by server processing. Use the up and down buttons to change the cover and sequence. Save optional descriptions before continuing. Incomplete uploads need to be reselected after a reload.
- Choose a palette, optionally enable music and choose whether multiple photos advance automatically. The two original scores in `apps/web/src/features/film/audio.ts` use Web Audio oscillators. Sound starts only when the viewer chooses Sound on. No third-party recordings are used.
- Review the draft at `/preview/[id]` in the original browser. On Review, personalize the suggested link and wait for the availability check. Publishing creates a URL at `WEB_ORIGIN/[slug]`, such as `/happy-birthday-sarah`, `/sarah-birthday-invitation` or `/ram-and-sita-wedding`. Localhost links work on the originating computer only. For remote recipients both configured origins must be reachable and served over HTTPS.

### Playing a celebration

Use the onscreen controls, swipe horizontally or use the left and right arrow keys while focused inside the player. Open the present or invitation by tapping it. Tap again to skip an opening animation. Letters wait for the reader, and longer text scrolls within the scene. Photos advance manually by default. With automatic advance enabled, the timer waits for a successful load. Guests can pause, retry or skip. Reduced motion turns off automatic photo changes and replaces the animated reveals with static scenes.

The original birthday and Birthday Bash include a candle interaction. The original birthday surprise has a reflection prompt when no photos are present. Birthday invitations use the letter or note scene for a party card with the invitation message. Guests can jump to Party details from the opening screen even without photos. Times are shown in the venue timezone and the countdown disappears when the party begins. The six additional designs skip an empty gallery. Wedding guests can jump directly to Details for directions, the local event time and a countdown. The countdown uses the wedding timezone and stops at the event time. No microphone or media permissions are needed.

The template registry in `apps/web/src/features/film/plan.ts` maps template IDs to ordered chapters. Scene components, scoped GSAP timelines, theme styles, the single-image preload buffer, and audio playback live alongside it. The gift, cake, envelope and decorative artwork were created for Dearly in SVG and CSS. The music uses original note sequences synthesized locally with no samples or third-party recordings. Only user uploads appear as photographs in recipient scenes. Social previews use generic titles, descriptions and artwork. Canonical and Open Graph URLs include the chosen slug, which may contain names. Anyone with the published link can still read the celebration.

### Draft access and storage

The Next.js route at `/api/editor` exchanges the Express creation response for a per-draft HttpOnly, SameSite Strict cookie scoped to that route. It expires after 30 days and uses Secure on HTTPS. The server forwards the editing credential to Express. Draft previews and media use that same proxy. Use the configured web origin consistently.

**Save a private recovery code before losing access.** On Review, after publishing or under My celebrations, choose Save a private recovery code → Generate new code. Keep it in a password manager, separate from the link for guests. The code is displayed once, works once and expires in 365 days. Generating another invalidates the previous code. Revoke code cancels recovery without signing out this browser.

On the other device visit `/manage` → Recover editing access. Enter the code to replace the previous editing credential and open the editor. Save a fresh code. Only saved content moves between browsers. Anyone with a valid code can take over the celebration. Without a saved code or an authorized browser there is no reset mechanism, including for older records.

Local storage holds the current draft ID for each template. Session storage holds the step, an unfinished-upload flag and text or settings awaiting a successful save. Same-origin scripts and anyone with access to the tab could read unfinished text. Closing the tab can discard unsaved changes. No editing tokens, photo binaries or base64 photos are stored there. Use one editor tab per draft. Autosave serialization applies within one tab.

## Local setup

Use Node.js 22.18+ on the 22 line or Node.js 24.11+ on the 24 line, Corepack, Docker and Docker Compose v2 or newer. Run commands at the repository root. Corepack reads the pinned pnpm version from `package.json`.

```sh
corepack enable pnpm
# On a fresh clone only, preserve any existing .env
cp -n .env.example .env
pnpm install --frozen-lockfile
pnpm infra:up
pnpm db:migrate
pnpm dev
```

The default web URL is [localhost:3000](http://localhost:3000). Express serves [health](http://127.0.0.1:4000/api/v1/health) and [templates](http://127.0.0.1:4000/api/v1/templates) on port 4000. PostgreSQL listens on 127.0.0.1:5432 and persists in the Compose volume `dearly_pgdata`. Compose waits for the database health check. Stop the application processes with Ctrl+C, then run `pnpm infra:down` to stop PostgreSQL and retain its data.

Before starting, check for port conflicts, for example with `ss -ltn` on Linux. The dev command also checks both app ports before listening. To use alternate ports, edit matching values in the ignored root `.env` together.

| Setting | Purpose |
| --- | --- |
| `WEB_PORT`, `WEB_ORIGIN` | Next dev port and exact browser origin allowed by CORS, e.g. 3001 and `http://localhost:3001` |
| `API_PORT`, `API_ORIGIN` | Express port and the origin used by Next and photo URLs, with no trailing slash |
| `POSTGRES_PORT`, `DATABASE_URL` | Host port and PostgreSQL connection URL. For port 5433 use `127.0.0.1:5433` in the URL |
| `POSTGRES_PASSWORD` | Local Compose password on first volume initialization. Match it in the URL and URL-encode special characters there |
| `STORAGE_DRIVER`, `LOCAL_STORAGE_DIR` | Default to `local` and `.storage` relative to the repo root. Keep the directory outside web and static file roots |

Use development-only credentials. Restart after editing configuration and rebuild the frontend after changing `API_ORIGIN`. Next exposes the web and API origins. Rebuild after changing either. Use the exact configured browser origin when making cross-origin requests.

## Workspace

- `apps/web` uses Next.js App Router, React, strict TypeScript, Tailwind CSS, a global error boundary and the typed client in `src/lib/api.ts`. GSAP, Motion and React Hook Form support the frontend.
- `apps/api` contains Express 5 routes and services, ownership middleware, storage adapters and the Prisma schema and SQL migrations. Prisma 7 uses the PostgreSQL driver adapter and a generated client in `src/generated/prisma`.
- `packages/shared` exports the Zod schemas, API types, photo limits and template registry. Content and settings use validated JSONB.
- `compose.yaml`, `pnpm-workspace.yaml`, `scripts/dev.mjs` and the root configs coordinate development without an external task runner.

| Command | Action |
| --- | --- |
| `pnpm dev` | Build shared types, generate Prisma Client and watch all three workspaces |
| `pnpm build` | Produce the shared package, API JavaScript and Next production build |
| `pnpm lint` | Run ESLint across all packages |
| `pnpm typecheck` | Generate clients and route types, then run strict TypeScript checks |
| `pnpm test` | Run frontend model tests and the Vitest and Supertest suite against temporary PostgreSQL and filesystem storage |
| `pnpm infra:up`, `pnpm infra:down` | Start and stop the local database |
| `pnpm db:migrate` | Apply committed migrations with Prisma Migrate deploy |
| `pnpm db:dev --name change_name` | Create a migration during development |
| `pnpm db:studio` | Start Prisma Studio |
| `pnpm prepare:apps` | Build shared types and regenerate Prisma Client |
| `pnpm --filter @dearly/api start` | Start the compiled API after building |
| `pnpm --filter @dearly/web start` | Serve the built web app, optionally with `PORT=3001` |

Tests use the local connection credentials to connect to the maintenance database `postgres`. The role needs permission to create databases, as supplied by Compose. Each run creates a random `dearly_test_*` database, deploys migrations there and removes only that database in a finally block. The runner forces a fresh temporary local storage directory even if the app uses R2. A separate adapter test sends signed S3 requests to a temporary loopback server using dummy credentials. Run through `pnpm test` so the isolation checks can verify the database name.

## API

Prefix every path below with `/api/v1`. JSON successes use `{"data": ...}`. Errors use `{"error":{"code":"...","message":"...","fields":["..."]}}` with optional field paths. Creates and uploads return 201, other successes return 200, and deletes return null data. Invalid requests return 400, missing or wrong credentials 401, missing or unpublished resources 404, a full gallery 409, oversize bodies 413 and unsupported photos 415. The API limits JSON to 64 KiB and requests to 120 per IP per minute, returning 429 when exceeded.

Creation returns `data.id`, a null `data.slug` and a single copy of `data.editToken`. Keep the token private. Owner requests require the header `Authorization: Bearer <editToken>`. The database stores only its SHA-256 digest. The owner can issue a separate recovery code. Both tokens use 32 random bytes. Only their digests are stored server-side. Keep credentials out of URLs, request logs and analytics. Share only the public slug URL. Publication is idempotent. Owner edits to an already published celebration are visible immediately.

| Method | Path | Access | Input or result |
| --- | --- | --- | --- |
| GET | `/health` | Public | Database probe, 503 if unavailable |
| GET | `/templates` | Public | Names, IDs, styles and supported preferences |
| POST | `/celebrations` | Public | Draft payload below |
| POST | `/celebrations/:id/recovery` | Owner | Issue or replace a private one-use code |
| DELETE | `/celebrations/:id/recovery` | Owner | Revoke the code |
| POST | `/recover` | Private code | Send `{"code":"…"}` to consume the code and receive a new edit token. The browser proxy sets the cookie and strips the token from JSON |
| GET | `/celebrations/:id` | Owner | Celebration with ordered media |
| PATCH | `/celebrations/:id` | Owner | Supply title, templateKey, complete content or partial settings. Type is immutable |
| DELETE | `/celebrations/:id` | Owner | Cascade metadata deletion and schedule object cleanup |
| POST | `/celebrations/:id/media` | Owner | Multipart `file` and optional `altText` |
| PATCH | `/celebrations/:id/media/reorder` | Owner | `{"mediaIds":["uuid1","uuid2"]}` with every current ID exactly once |
| PATCH | `/celebrations/:id/media/:mediaId` | Owner | Set `altText` or send `{}` to clear it |
| DELETE | `/celebrations/:id/media/:mediaId` | Owner | Delete a photo and compact the order |
| POST | `/links/availability` | Public | Send `{"slug":"our-special-day"}`. Returns `available` and, if taken, a suggested `alternative` when available |
| POST | `/celebrations/:id/publish` | Owner | Send `{"slug":"our-special-day"}` or omit the slug to use the name-based suggestion. Read the final `data.slug` from the response |
| GET | `/public/celebrations/:slug` | Public | Published presentation and media or 404. Excludes the celebration UUID, private title, record timestamps and credentials |
| GET | `/media/:mediaId` | Owner or published | Optimized WebP bytes, fetched from each media item's `url` |

### Example birthday

```sh
curl -sS http://127.0.0.1:4000/api/v1/celebrations \
  -H 'Content-Type: application/json' \
  -d '{
    "type": "BIRTHDAY",
    "templateKey": "birthday-cinematic",
    "title": "Happy birthday, Anu",
    "content": {
      "recipientName": "Anu",
      "senderName": "Maya",
      "message": "Make a wish!",
      "date": "2027-05-01",
      "closingMessage": "With love"
    },
    "settings": { "theme": "rose", "playbackSpeed": "slow", "autoplay": false }
  }'
```

### Birthday invitation content

Existing birthday records without a mode behave like `SURPRISE`. To invite guests, keep `type` as `BIRTHDAY` and use the following `content` in a create or update request. Surprises accept an optional birthday `date`. Invitations require `eventDate` instead. Supply the time in 24-hour format and a timezone such as `Asia/Kathmandu`. The directions URL is optional.

```json
{
  "mode": "INVITATION",
  "recipientName": "Sarah",
  "senderName": "Avery",
  "message": "Join us for a garden party!",
  "eventDate": "2032-05-22",
  "time": "16:30",
  "timezone": "America/New_York",
  "venue": "Rose Garden, Brooklyn",
  "directionsUrl": "https://example.org/garden"
}
```

### Example wedding payload

```json
{
  "type": "WEDDING",
  "templateKey": "wedding-elegance",
  "title": "Anu and Sam",
  "content": {
    "coupleNames": ["Anu", "Sam"],
    "weddingDate": "2027-03-01",
    "time": "16:30",
    "timezone": "Asia/Kathmandu",
    "venue": "The Garden",
    "invitationMessage": "Celebrate with us",
    "directionsUrl": "https://example.org/directions"
  }
}
```

Birthday date and closing message, wedding directions URL and all settings are optional. The API defaults to the first palette in the template metadata, normal speed, autoplay off and music off. Both original templates retain the original six compatible API palettes. New designs accept only their advertised palettes. The optional boolean `settings.ornaments` applies to Sacred Beginnings and defaults visually to enabled. Only The Wedding Edit accepts `content.story` (up to 1,500 characters). Change a template and its palette together when updating via the API. The `music` boolean enables the playback control independently of autoplay.

## Photo storage

Upload one JPEG, PNG or WebP per request with a maximum of 10 MiB each and 10 per celebration. Sharp checks the actual format, rejects invalid or animated input, applies orientation, limits decoded input to 50 megapixels, fits the result inside 2048 × 2048 and writes WebP without retaining EXIF or GPS. The API generates random object keys and returns only access-checked delivery URLs. To preview a draft, fetch its photo with the owner header.

Writes lock the celebration row. The initial migration defers the unique photo position constraint until commit for atomic swaps. Preserve that SQL behavior in future migrations. Uploads register a cleanup record before writing bytes and clear it when metadata commits. Deletions queue keys in the same transaction as metadata removal. Failed cleanup retries every minute, and interrupted uploads become eligible after an hour. Keep storage and database backups together.

To use Cloudflare R2, configure a private bucket with public access disabled. Set `STORAGE_DRIVER=r2` and provide `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` for a bucket-scoped read/write API token. Restart the API. It uses the S3 SDK with region `auto` and proxies reads after authorization. Switching storage providers does not migrate existing objects. Copy all objects under the same keys before switching an existing database.

Configuration references include the [Prisma 7 PostgreSQL guide](https://www.prisma.io/docs/v7/prisma-orm/quickstart/postgresql), [Next installation guide](https://nextjs.org/docs/app/getting-started/installation), [Tailwind Next guide](https://tailwindcss.com/docs/installation/framework-guides/nextjs) and [R2 SDK guide](https://developers.cloudflare.com/r2/examples/aws/aws-sdk-js-v3/).

## Publishing and privacy

Public links use 3–80 lowercase ASCII letters, digits and single hyphens. The editor and API normalize spaces, accents and punctuation. Names that cannot be converted use a birthday or wedding fallback. Application paths, infrastructure names and static assets are reserved in `packages/shared/src/links.ts`. Update that list before adding new root routes.

The editor checks after a 350 ms pause via `POST /api/editor/availability` and keeps manual choices in the current tab through preview and reload. Only a successful publish claims the address. If two people publish the same address, the unique database index lets one succeed and the other receives HTTP 409 (`SLUG_TAKEN`). The losing draft can use another address. Invalid choices return 400. Publication retries with the same address are safe. A different address on an already published record returns 409 (`LINK_FIXED`). Ordinary content edits cannot modify the address.

Anyone who knows or guesses a link can view the celebration. Avoid sensitive details in addresses, which may appear in browser history or access logs. Existing `/c/[slug]` links redirect permanently when the identifier is a valid root slug. Older mixed-case or otherwise incompatible identifiers keep their original address and exact spelling. Both routes serve published records only.

The success page includes a miniature, copy and device sharing where supported, a selectable fallback URL, editing and deletion. Visit My celebrations at `/manage` on the web origin in the browser with editing access. It lists publications and recovered drafts by locally remembered ID. Recovering a draft preserves any unfinished work on the same template in this browser. Saved edits go live immediately at the same URL. Delete on Review or after publishing to revoke new requests and queue both photo sizes for removal. Anyone with the unlisted link can forward or save its contents. The privacy page at `/privacy` explains access, cookies, and removal. Save a private code to recover from an expired or lost editing cookie.

New uploads over 960 pixels on the longest side also get a 960-pixel WebP. Append `?size=mobile` to a media URL for that variant. Smaller and older uploads return the existing image. Each side of an input is limited to 16,000 pixels. Responses use private, no-store caching. Keep intermediate caches disabled for personal pages and media.

## Browser verification

With local PostgreSQL running and free ports 3011 and 4011, run the following from the root.

```sh
pnpm exec playwright install chromium firefox
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm e2e
pnpm audit
```

See [verification notes](VERIFICATION.md) for measured results and limits. The browser runner provisions disposable storage and a migrated database just like the API suite. It builds Next for the test ports, runs Playwright, then rebuilds with the original environment. Avoid parallel builds or a running production Next server in the same checkout. Set `CHROME_CHANNEL=chrome` for installed Google Chrome. Set `MEASURE=1` to sample Chrome resource sizes, layout shifts, heap, task duration and API timings using synthetic records. Browser viewports do not replace physical phone testing.

## VPS deployment and recovery

See [Deployment](DEPLOYMENT.md) for the two production images, Caddy routing, migrations, backup commands, restore drill and rollback. Only Caddy publishes ports. Compose sets `API_HOST=0.0.0.0` inside the private application network, `BEHIND_PROXY=true` for one trusted hop, and `INTERNAL_API_ORIGIN=http://api:4000` on the web server. Leave these unset for local development. Production needs a private R2 bucket and an HTTPS domain.

## Limits and follow-up

- The anonymous API allows 15 creation, 45 link availability, 8 recovery exchange, 12 code issuance and 36 upload attempts within the 120 requests per IP each minute, excluding health checks. The API admits 12 concurrent uploads per process. Shared networks can hit these limits. Counters reset on restart. Distributed abuse, storage exhaustion and unwanted content are still possible. Monitor usage, pending deletions and error rates, and plan abuse reporting and takedown procedures before broad promotion.
- Abandoned drafts have no automated expiry. The cleanup worker handles interrupted writes and queued deletions. It does not expire saved celebrations. Cookie expiry without a recovery code can leave inaccessible drafts. Confirm a retention policy before scheduling any purges.
- Local tests cover R2 request signing against a loopback fixture. Live R2 access, public TLS, off-host recovery and physical mobile sharing need environment-specific checks.

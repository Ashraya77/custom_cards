# Dearly verification · 17 December 2026

## Current local results

The production-mode browser run used local PostgreSQL and disposable media. Reproduction commands are in [Browser verification](README.md#browser-verification). Run `CHROME_CHANNEL=chrome MEASURE=1 pnpm e2e` with installed Google Chrome and Playwright Firefox. Optional `CAPTURE`, `LINK_CAPTURE` and `PARTY_CAPTURE` paths save collection, editor and invitation screenshots.

- 19 web model tests, 16 API and storage tests and 18 browser tests passed. The browser suite includes 2 recovery cases, 4 birthday invitations, 6 Chrome and Firefox workflow cases and 6 additional template cases in Chrome.
- The original designs went through both browsers. Chrome covered all eight templates, both birthday modes, in-editor and full-screen previews, and recovery of both a draft and a published link. Tests include failed saves, an invalid upload, cross-origin denial, lost editing access, replay, auto advance and reduced motion. Clipboard and native sharing fallbacks use simulated browser APIs.
- The editor checks span 320, 360, 390, 430, 768, 1024 and 1440 CSS pixels. Additional local Chrome runs checked all 12 design and experience combinations with 0, 1 and 10 photos, 100-character names, long messages, mixed aspect ratios, delayed images, retry after an unavailable image, portrait and landscape. An invitation rerun after Birthday Bash spacing changes reported no further overflow flags. Audio checks under simulated latency covered silence on entry, playback, replay, mute and cleanup across all eight samples.
- Both Docker images built. The test Compose project used a loopback Caddy certificate, a separate PostgreSQL volume and temporary local storage in place of R2. Health, redirects, certificate verification against the local CA, private media, publication, cookies, recovery, deletion, clean shutdown and repeated migration startup passed. A separate database restored from the test archive matched the source counts of two synthetic celebrations, two media rows and four migrations after restarting PostgreSQL. Both image sizes were copied for the test fixtures.
- A scan of 45 standalone browser chunks found none of the configured database secrets or internal credential hash field names checked. This check and the access tests have a limited scope.
- Public certificate issuance, external domain routing, live R2 permissions and object recovery, encrypted off-host restores and physical-device sharing remain unverified. See [deployment and restore checks](DEPLOYMENT.md).

### Chrome sample

One local run with a fresh context per page at 390 × 844, unthrottled, about 1.6 seconds after load. The recipient fixture was a birthday surprise without photos. Resource Timing reports encoded resource body bytes. Task duration and heap came from Chrome DevTools Protocol. Shift sum excludes shifts after recent input.

| Page | JS bytes | Font bytes | Shift sum | Task ms | Used JS heap MB |
| --- | ---: | ---: | ---: | ---: | ---: |
| Home | 185,184 | 118,928 | 0.00024 | 195 | 4.56 |
| Birthday editor | 308,946 | 73,376 | 0.00093 | 172 | 6.16 |
| Birthday recipient | 216,766 | 118,928 | 0.00080 | 201 | 4.85 |

Median loopback public API time was 3.63 ms over 12 requests. These measurements vary with host load. The editor loads more JavaScript than in the older sample below. The interactive phone preview uses the existing presentation components with a separate viewport, and loads only the selected design when shown. The historical sample predates multiple feature changes and does not isolate the cost of the preview.

## Historical verification

These measurements and test counts predate personalized links, birthday invitations and editing recovery. See the [current checks](README.md#browser-verification) for reproduction commands.

## Local checks

- Workspace ESLint, TypeScript, production builds, eight frontend tests, eleven API and storage tests and pnpm audit passed. The dependency audit reported no known vulnerabilities. A separate check scanned 29 compiled client JavaScript chunks for configured database secrets and sensitive field names.
- Playwright runs against production-mode Next and Express using local PostgreSQL and disposable files. Each browser gets its own API process to keep the normal per-IP limits enabled. The browser tests use synthetic names, template images, and a second browser context for recipients. The simulated save outage returns HTTP 503. The sharing test simulates a failed device share with no clipboard API.
- The editor was checked at widths 360, 390, 430, 768 and 1360. Additional tests exercise a landscape change during opening, reduced motion, keyboard activation, playback, photo ordering and alt text, failed uploads, restored saves, updated public content, private media, deletion and invalid links. The preview and published player share the same scene components.
- With Chrome touch emulation, 4× CPU throttling, 100 ms latency and 200,000 bytes/s download throughput, a tap could initially arrive before hydration. The final build displays a loading cue until interaction is available. A repeat test reached the reveal, skipped the animation and deleted the record. This was local emulation.
- Both application images built. The local Compose drill used a private test volume, loopback HTTP and temporary local photo storage. Caddy routed both /api/v1 and Next requests. Both migrations applied, subsequent startup reported no pending changes, and a dump restored into a new database with four synthetic records and two migration entries. Container recreation preserved the database. The temporary Compose project and volumes were removed after testing.
- The HTTPS Caddyfile and production Compose configuration validated with sample values. Real domain issuance, external network access, live R2, bucket recovery and native device share sheets remain unverified. The signed S3 fixture uses a loopback server.

## Measurements

Use `CHROME_CHANNEL=chrome MEASURE=1 pnpm e2e` with installed Chrome and Playwright Firefox. The sample uses fresh browser contexts at 390 × 844, local production servers, no CPU or network throttling and a birthday without photos. It reads browser resource timing and Chrome DevTools Protocol metrics shortly after load. Task time is aggregate main-thread task duration over the observation interval. The shift column sums layout shifts without recent input. These single samples are sensitive to host load and do not represent field scores.

The birthday page and wedding page each fetched eleven initial JavaScript resources through the isolated Caddy stack. A content check found only the selected template's opening artwork in each set. Shared playback controls, fonts and motion code still load on both. Database access uses the unique slug for public lookup, the primary key for owner checks and the compound celebration and sort-order index for gallery reads. Reorders execute at most ten updates within a transaction. The cleanup worker scans indexed due dates in batches of 50.

All six Playwright cases passed on the final run, three in Chrome and three in Firefox.

| Page | JS bytes before → after | Font bytes after | Shift sum before → after | Task ms before → after | Used JS heap MB before → after |
| --- | ---: | ---: | ---: | ---: | ---: |
| Home | 180,012 → 180,012 | 118,928 | 0.00046 → 0.00046 | 161 → 206 | 3.63 → 4.53 |
| Birthday editor | 236,438 → 237,219 | 73,376 | 0.02299 → 0.02299 | 148 → 161 | 5.10 → 6.15 |
| Birthday recipient | 247,374 → 214,763 | 118,928 | 0.00070 → 0.00070 | 244 → 204 | 5.10 → 4.99 |

The recipient loaded 13.2% less encoded JavaScript. The editor grew by 781 bytes. The local public API median was 4.05 ms over 12 requests. For comparison with the original sampling convention, the seventh sorted request took 4.07 ms against 9.90 ms before. The difference does not establish a database speedup. Task and heap readings varied between runs, including increases on home and editor. Test these on target devices before making latency or memory guarantees.

## Phase 6 collection verification

The Phase 5 performance table above is a historical baseline for the original player. The six additional designs use separate lazy imports, locally served typefaces and shared player and image-buffer code.

- The eight registry IDs include both original records. Invalid template and occasion pairs, unsupported palettes, unsupported story fields and ornament settings are rejected. Existing records require no data migration.
- The Playwright collection suite creates each design through the wizard, uploads a photo, switches to the second palette, restores the draft, previews and publishes it. Each recipient uses a separate browser context. The checks cover message text, photo loading, event details and links, replay, the optional story and the ornament switch. The collection runs in Chromium. The original birthday and wedding workflows also run in Firefox.
- Set `CAPTURE=/tmp/dearly-scenes` when running `pnpm e2e` to save all 136 recipient screenshots. Each scene is captured at 360 × 740, 390 × 844, 430 × 844 and 1360 × 844 with reduced motion enabled. The [collection inventory](README.md#the-collection) links to the 390-pixel scene sheets. The sample photos are bundled assets uploaded through the actual media API. Test publication URLs expire with the disposable database.
- Separate Chrome touch sessions played all six samples with motion enabled, including their opening and closing interactions and replay. The live gallery and all eight opening screens were checked at the four widths. Browser fixtures covered 100-character names, long messages, empty albums and ten-photo playback. The ten-photo stress run used repeated fixture images and distinct alt text to check ordering.
- Physical Android, iOS and in-app messaging browsers remain unverified. The tests used local storage and local PostgreSQL. No external deployment or live R2 verification was performed.

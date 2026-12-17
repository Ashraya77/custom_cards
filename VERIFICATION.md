# Phase 5 verification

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

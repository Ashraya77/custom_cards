# Dearly on one Linux host

Use a maintained Docker Engine with Compose v2 supporting health check start intervals and `up --wait`. Keep the checkout, Docker socket and environment accessible only to trusted operators. Limit inbound access to 80/443 TCP and restricted administration. Point the domain's DNS records at the server. Use direct DNS while following this configuration. An additional CDN or proxy requires reviewing trusted IP headers and cache rules.

## First release

```sh
umask 077
cp -n .env.production.example .env.production
chmod 600 .env.production
openssl rand -hex 32
```

Set the generated hex value as POSTGRES_PASSWORD before initializing the volume. Set PUBLIC_ORIGIN to the exact HTTPS origin without a trailing slash, such as https://celebrate.example.com. Configure the four R2 values from a token restricted to read and write only this private bucket. Disable public bucket URLs. Never commit the file, print expanded Compose configuration to CI logs or pass credentials as build arguments. Only the public origin is compiled into the web image. It controls URLs and editor origin checks. Changing it requires rebuilding. Changing the password in the file alone cannot rotate an initialized database password.

Run these commands in the checkout. Use a unique RELEASE tag for each build and record the matching source revision, configuration and image IDs.

```sh
dearly() { docker compose --env-file .env.production -f compose.production.yaml "$@"; }
export RELEASE=v1
dearly config -q
dearly build api web
dearly up -d --wait --wait-timeout 180
dearly ps -a
dearly logs --tail=30 migrate
curl -fsS https://celebrate.example.com/api/v1/health
```

Substitute your domain in the probe. PostgreSQL 17 persists in the project's data volume. A one-shot container runs Prisma migrate deploy after database health succeeds. Its normal exit code is zero. The API waits for migrations, then Next and Caddy start in sequence. Prisma Client is generated while building. Never use migrate dev, reset or db push here. Keep the project name and data volume stable. Do not run down with volume removal.

[Caddy proxying](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy) preserves /api/v1/* for Express. Next handles `/api/editor`, root-level personalized links, legacy `/c/*` links and the other pages. Keep the catch-all proxy to Next and avoid logging personal link paths. Caddy manages HTTPS and stores certificate state on persistent volumes. Keep app and database ports internal. Next uses [request-specific CSP nonces](https://nextjs.org/docs/app/guides/content-security-policy). Avoid caching HTML or overriding CSP on a proxy.

Back up existing installations before deploying. Review committed SQL under `apps/api/prisma/migrations`. The fourth migration, `20261217010000_recovery_codes`, adds a nullable unique recovery digest and nullable expiry to Celebration. It leaves existing edit tokens, links, content and photos intact. The unique index can briefly block writes. Older records need their current editing session to issue a first code. Deploy the API and web builds together. The public response now omits private record metadata.

Deploy the personalized link migration with the updated API and web builds during the same maintenance window. It preserves published identifiers and releases unused random draft identifiers. Older API builds expect a non-null draft slug.

Verify the certificate, HTTP redirect, template list, creation, upload, preview and publication with non-personal test data. In a separate browser check the unlisted link and confirm direct access to unpublished media fails. Check canonical URLs and legacy redirects. Verify Secure, HttpOnly, SameSite Strict cookies scoped to `/api/editor`. Save a code, recover from My celebrations in the second browser, confirm the first browser cannot edit, then verify code reuse fails. Delete the record and verify both R2 objects disappear and the URL stops working. Keep request bodies, cookies, query strings and authorization headers out of logs. Stop with `dearly stop caddy web api` to allow in-flight work to drain. Confirm the API shutdown message with `dearly logs --tail=20 api` and restart with `dearly up -d --wait --wait-timeout 180`.

Check logs, disk space, memory, backup freshness and the PendingDeletion backlog regularly. Test resource limits on the target host.

## Consistent backup

Schedule backups and test restores. For a simple consistent snapshot, pause writers during a maintenance window. Run in a shell with the helper above and the deployed RELEASE. Use a restricted directory outside the checkout.

```sh
set -eu
umask 077
mkdir -p "$HOME/dearly-backups"
archive="$HOME/dearly-backups/$(date -u +%Y%m%dT%H%M%SZ).dump"
dearly stop caddy web api
dearly exec -T postgres pg_dump -U dearly -Fc dearly > "$archive"
dearly exec -T postgres pg_restore -l < "$archive" > /dev/null
sha256sum "$archive" > "$archive.sha256"
```

While writes are stopped, copy all private bucket objects to an independent, dated backup with a separately configured S3-compatible tool. For example, with an rclone remote named dearly-r2, run the following with your bucket name.

```sh
rclone copy dearly-r2:BUCKET "$archive.media"
rclone check dearly-r2:BUCKET "$archive.media" --download
dearly up -d --wait --wait-timeout 180
```

Confirm the services restart even after a failed backup. Investigate any incomplete set. Preserve both storageKey and mobileKey objects exactly. Keep matching database, objects, environment recovery material and release details protected off-host with encryption and restricted access. Define backup expiry and account for deleted records when restoring. A database dump contains personal data and token digests.

## Restore drill and rollback

Use an isolated host or a new empty database with a unique name. The following creates a separate database and fails if that name exists. Run with the verified archive path and a running PostgreSQL service.

```sh
set -eu
sha256sum -c "$archive.sha256"
target="restore_$(date -u +%Y%m%d%H%M%S)"
dearly exec -T postgres createdb -U dearly "$target"
dearly exec -T postgres pg_restore -U dearly -d "$target" --exit-on-error --no-owner --no-privileges < "$archive"
dearly exec -T postgres psql -U dearly -d "$target" -c 'SELECT count(*) FROM "Celebration"; SELECT count(*) FROM "CelebrationMedia"; SELECT count(*) FROM _prisma_migrations;'
```

Restore objects to a new private bucket under the same keys. Point **both** migrate and api DATABASE_URL settings at the restored database in a protected Compose override. Use the matching bucket credentials and release. Validate unpublished access, photo ordering, deletion jobs and previously deleted links before reopening traffic. Avoid connecting a drill to live storage because the cleanup worker can delete objects.

For upgrades, build under a new RELEASE, review migration SQL and take a paired backup. Keep writers stopped through schema changes. Run the first release up command to apply committed migrations. Keep the prior images and deployment files. If the schema remains compatible, restore the previous configuration and RELEASE and run up without rebuilding. For incompatible changes, keep traffic stopped and roll forward with a reviewed repair migration or switch to a verified paired restore. Reconcile writes and removals since the snapshot before cutover. A restore can also revive replaced editing credentials and consumed or revoked codes. Reconcile those changes before accepting requests. Preserve the failed volume for investigation.

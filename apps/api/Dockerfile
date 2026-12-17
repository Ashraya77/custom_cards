FROM node:22-bookworm-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates openssl && rm -rf /var/lib/apt/lists/* && corepack enable
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter dearly --filter @dearly/api... install --frozen-lockfile
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN DATABASE_URL=postgresql://localhost/build pnpm prepare:apps && pnpm --filter @dearly/api build

FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/packages/shared packages/shared
COPY --from=build /app/apps/api apps/api
WORKDIR /app/apps/api
ENV NODE_ENV=production API_HOST=0.0.0.0
USER node
CMD ["node","dist/server.js"]

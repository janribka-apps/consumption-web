# syntax=docker/dockerfile:1

# Node major version: the source of truth is .nvmrc. CI passes it as a build arg; the default
# here is for local builds and CI fails if it differs from .nvmrc.
ARG NODE_VERSION=26

FROM node:${NODE_VERSION}-alpine AS build
WORKDIR /app
# Node 25+ no longer bundles corepack; it installs the pnpm version from packageManager.
RUN npm install -g corepack@0.37.0 && corepack enable

COPY src/ .

# The store cache mount keeps downloaded packages between builds. Do not split
# this into "pnpm fetch" + "pnpm install --offline": that breaks resolution of
# babel-plugin-react-compiler (only an undeclared peer of @vitejs/plugin-react).
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

# Image se stavi jednou pro vsechna prostredi. Hodnoty, ktere se mezi
# prostredimi lisi (API_BASE_URL, ENABLE_DEVTOOLS), se ctou za behu z
# /config.js (viz docker/prod/40-runtime-config.sh). Pri buildu zustava jen
# base path assetu; VITE_API_BASE_URL je fallback, kdyz config.js nic nenastavi.
ARG VITE_PUBLIC_URL=/
ARG VITE_API_BASE_URL=/api
RUN { \
      echo "VITE_PUBLIC_URL=\"${VITE_PUBLIC_URL}\""; \
      echo "VITE_API_BASE_URL=\"${VITE_API_BASE_URL}\""; \
    } > apps/web/.env.production

RUN pnpm --filter web build:production

# Pinned by digest: Dependabot opens a monthly PR with the new digest (base image rebuilds), and its merge
# makes a release. Moving to a new nginx stable branch (1.32) is a manual PR.
FROM nginx:1.30-alpine@sha256:83cc137be6094da4a311e2882a048eb15d463ff06250f4c05dd611d27468bdce AS runtime

# Alpine balicky v samotnem base image casem zastaravaji (i kdyz je tag
# "1.30-alpine" fixni) - apk upgrade stahne aktualni bezpecnostni zalatky
# bez ohledu na to, jak stary je konkretni base image tag.
RUN apk update && apk upgrade --no-cache

COPY --from=build /app/apps/web/dist /usr/share/nginx/html
COPY docker/prod/nginx.conf /etc/nginx/conf.d/default.conf
COPY --chmod=0755 docker/prod/40-runtime-config.sh /docker-entrypoint.d/

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]

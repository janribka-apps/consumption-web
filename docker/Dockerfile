# syntax=docker/dockerfile:1

FROM node:24-alpine AS build
WORKDIR /app
RUN corepack enable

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

FROM nginx:1.27-alpine AS runtime

# Alpine balicky v samotnem base image casem zastaravaji (i kdyz je tag
# "1.27-alpine" fixni) - apk upgrade stahne aktualni bezpecnostni zalatky
# bez ohledu na to, jak stary je konkretni base image tag.
RUN apk update && apk upgrade --no-cache

COPY --from=build /app/apps/web/dist /usr/share/nginx/html
COPY docker/prod/nginx.conf /etc/nginx/conf.d/default.conf
COPY --chmod=0755 docker/prod/40-runtime-config.sh /docker-entrypoint.d/

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]

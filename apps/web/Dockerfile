# Build context is the REPO ROOT (packages/shared is needed):
#   docker build -f apps/web/Dockerfile --build-arg VITE_API_URL=http://localhost:3001 .
FROM node:22-alpine AS build
RUN corepack enable
WORKDIR /repo
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile --filter @veyra/web...
COPY packages/shared packages/shared
# Selective copy: host node_modules must never enter the image (no root .dockerignore yet).
COPY apps/web/index.html apps/web/tsconfig.json apps/web/vite.config.ts apps/web/
COPY apps/web/build apps/web/build
COPY apps/web/public apps/web/public
COPY apps/web/src apps/web/src
ARG VITE_API_URL=http://localhost:3001
ARG VITE_FX=on
ENV VITE_API_URL=$VITE_API_URL VITE_FX=$VITE_FX
RUN pnpm --filter @veyra/web build

FROM nginx:1.27-alpine
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
# CSP hashes are produced by the build; nginx includes them in every location.
RUN cp /usr/share/nginx/html/security-headers.inc /etc/nginx/conf.d/security-headers.inc
EXPOSE 80

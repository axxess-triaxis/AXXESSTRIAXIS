FROM node:22-alpine AS deps
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM node:22-alpine AS builder
WORKDIR /app
RUN corepack enable
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN corepack enable && chown node:node /app
COPY --from=builder /app/package.json ./package.json
COPY --from=builder --chown=node:node /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/node_modules ./node_modules
# SonarCloud docker:S6471: run as the image's unprivileged `node` user, not root. Port 3000 needs
# no root. .next is owned by node so `next start` can write its image/ISR cache, and /app itself
# is owned by node so tesseract.js can cache its language data in the working directory (its
# default cachePath), as it could when this ran as root.
USER node
EXPOSE 3000
CMD ["pnpm", "run", "start"]

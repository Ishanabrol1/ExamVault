FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/ai-gateway/package.json ./apps/ai-gateway/

RUN npm install -g pnpm@9 && pnpm --filter @examvault/ai-gateway install --frozen-lockfile

COPY apps/ai-gateway ./apps/ai-gateway
RUN pnpm --filter @examvault/ai-gateway build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/apps/ai-gateway/dist ./dist
COPY --from=builder /app/apps/ai-gateway/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/ai-gateway/node_modules ./node_modules_local

EXPOSE 8002
CMD ["node", "dist/index.js"]

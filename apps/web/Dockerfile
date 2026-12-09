FROM node:22-alpine AS builder
WORKDIR /app
COPY apps/web/package.json ./
RUN npm install --no-audit --no-fund
COPY apps/web ./
RUN npm run build

FROM node:22-alpine AS runner
RUN adduser -D -u 10003 fnweb
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
USER fnweb
EXPOSE 3000
CMD ["node", "server.js"]

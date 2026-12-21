FROM node:26.14 AS builder

WORKDIR /app

COPY . .

RUN npm ci

RUN npm run build

FROM builder AS production-deps

RUN npm prune --omit=dev --ignore-scripts

FROM node:26.14-slim AS runtime

WORKDIR /app

ENV NODE_ENV=production

COPY --from=builder /app/package.json /app/package-lock.json ./
COPY --from=builder /app/dist ./dist
COPY --from=production-deps /app/node_modules ./node_modules

USER node

CMD ["npm", "run", "start:prod"]

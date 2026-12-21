FROM node:26.14 AS builder

WORKDIR /app

COPY . .

RUN npm ci

RUN npm run build


FROM node:26.14 AS runtime

ENV NODE_ENV=production

WORKDIR /app

COPY --from=builder /app/package.json /app/package-lock.json ./
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules

USER node

CMD ["npm", "run", "start:prod"]

# Build context: repository root (uses the monorepo lockfile)
FROM node:24-alpine
WORKDIR /app

COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci -w backend --omit=dev

COPY backend/src backend/src

WORKDIR /app/backend
ENV NODE_ENV=production
USER node
EXPOSE 5000
CMD ["node", "src/server.js"]

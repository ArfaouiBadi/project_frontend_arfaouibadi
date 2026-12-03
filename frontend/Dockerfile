# Build context: repository root (uses the monorepo lockfile)
FROM node:24-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci -w frontend

COPY frontend frontend
# Vite inlines VITE_* variables at build time, so they are build args, not runtime env
ARG VITE_API_URL
ARG VITE_STRIPE_PUBLISHABLE_KEY
RUN npm run build -w frontend

FROM nginx:alpine
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html
EXPOSE 80

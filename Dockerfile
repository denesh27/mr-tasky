# Stage 1: Build React 19 + TypeScript + Vite SPA
FROM node:22-alpine AS frontend-builder

WORKDIR /build/frontend

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build

# Stage 2: Unified Production Express 5 API + SPA + Real-Time SSE Server
FROM node:22-alpine

RUN apk add --no-cache su-exec

WORKDIR /app

COPY backend/package*.json ./
RUN npm ci --omit=dev

COPY backend/src ./src
COPY --from=frontend-builder /build/frontend/dist ./public

RUN mkdir -p /app/uploads /app/secure_uploads /data \
  && chown -R node:node /app /data

ENV NODE_ENV=production
EXPOSE 5000

CMD ["sh", "-c", "DATA_ROOT=\"${UPLOAD_DATA_DIR:-/app}\" && mkdir -p \"$DATA_ROOT/uploads\" \"$DATA_ROOT/secure_uploads\" && chown -R node:node \"$DATA_ROOT/uploads\" \"$DATA_ROOT/secure_uploads\" && exec su-exec node sh -c 'node src/db/migrate.js && node src/db/seedDemo.js && exec node src/index.js'"]

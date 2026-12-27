FROM node:24-bookworm-slim AS build
WORKDIR /ui
COPY apps/hub-frontend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY apps/hub-frontend/ ./
ENV NG_BUILD_MAX_WORKERS=2
RUN npm run build -- --configuration production

FROM node:24-bookworm-slim
WORKDIR /app
COPY backend/package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY backend/src ./src
COPY backend/scripts/restore.mjs ./scripts/restore.mjs
COPY --from=build /ui/dist/hub-frontend/browser /app/web
ENV NODE_ENV=production ALBI_WEB_DIR=/app/web PORT=8080
USER node
EXPOSE 8080
CMD ["node","src/render-start.js"]

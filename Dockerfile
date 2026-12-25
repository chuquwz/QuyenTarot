FROM node:24-alpine AS frontend
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY scripts/ scripts/
COPY public/ public/
COPY src/ src/
RUN npm run build

FROM golang:1.26-alpine AS backend
WORKDIR /app
COPY go.mod main.go ./
COPY --from=frontend /app/dist ./dist
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /quyen .

FROM scratch
COPY --from=backend /quyen /quyen
ENV PORT=8080 APP_ENV=production GOMEMLIMIT=128MiB GOMAXPROCS=1
EXPOSE 8080
USER 65532:65532
ENTRYPOINT ["/quyen"]

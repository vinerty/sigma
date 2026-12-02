FROM golang:1.26-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -o /out/api ./cmd/api

FROM alpine:3.22
RUN apk add --no-cache ca-certificates wget \
    && adduser -D -u 10001 sigma \
    && mkdir -p /data/uploads \
    && chown sigma:sigma /data/uploads
WORKDIR /app
COPY --from=build /out/api /app/api
COPY migrations /app/migrations
USER sigma
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --retries=10 CMD wget -qO- http://127.0.0.1:8080/api/health || exit 1
CMD ["/app/api"]

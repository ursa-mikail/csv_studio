FROM golang:1.22-alpine AS builder
WORKDIR /app
COPY go.mod ./
# Download deps (go.sum will be generated if missing/empty)
RUN go mod download 2>/dev/null || true
COPY . .
RUN go mod tidy && \
    CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /csv-studio-server ./cmd/server

FROM alpine:3.19
RUN apk --no-cache add ca-certificates tzdata
WORKDIR /root/
COPY --from=builder /csv-studio-server .
EXPOSE 8080
CMD ["./csv-studio-server"]

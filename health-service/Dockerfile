FROM golang:1.23-alpine AS build
WORKDIR /src
COPY go.mod ./
COPY . .
RUN CGO_ENABLED=0 go build -trimpath -o /health ./cmd/server
FROM alpine:3.21
RUN adduser -D -u 10001 app
USER app
COPY --from=build /health /health
EXPOSE 8080
ENTRYPOINT ["/health"]

# Go health service (work in progress)

Standalone service for liveness and authorized service-status lookup. `GET /health` reports only process liveness. `GET /health?service_id=12` forwards the caller's `sessionid` cookie to the fixed, operator-configured Django upstream; authorization remains the upstream's responsibility. The upstream must be trusted, private, and use TLS when traversing an untrusted network. No response containing customer status is cached.

This component is not yet integrated with Django or the reverse proxy. The code and tests have not yet been executed in this workspace: Go toolchain and Docker are unavailable. Do not treat it as verified or expose it publicly until integration and security tests pass.

With Go 1.22+ installed: `go test ./...` and `go run ./cmd/server`. Configure `API_BASE_URL` (default `http://backend:8000`) and `LISTEN_ADDR` (default `:8080`). The service does not check the actual health of a VPS.

# Cloud Customer Platform — work in progress

This repository is an incomplete interview project. The authoritative scope and acceptance checklist is [PROJECT_CHECKLIST.md](PROJECT_CHECKLIST.md). It is **not ready for production or public exposure**. Several features, security checks, end-to-end tests, and a verified deployment remain outstanding.

## Local prototype (not yet verified)

Requires Docker and Docker Compose. Proposed command: `docker compose up --build`. It should expose the app at `http://localhost:8080` and create demo accounts with a local-only password `local-demo-change-me`; this workflow has not yet been executed end-to-end. Default settings and credentials are for a local demonstration only. PHP and Go integration have not been verified. Database is persistent in a Docker volume.

Components: Next.js frontend, Django REST API, PostgreSQL, Go health service, PHP client, and Caddy reverse proxy. User-facing UI is Persian/RTL. A Go health response is process liveness, not evidence that a customer's VPS is operational.

Backend smoke tests ran on SQLite using a separate test environment; PostgreSQL, Docker, PHP and Go remain unverified. Project source uses AI assistance and must be reviewed and understood by the candidate before submission.

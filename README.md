# Cloud Customer Platform

A full-stack customer and cloud-service management platform created as an interview project.

The system demonstrates a production-oriented architecture across a Persian RTL web interface, a Django REST API, PostgreSQL, an independent Go health service, a PHP API consumer, and a Docker/Caddy deployment.

## Product scope

The platform supports:

- Session-based authentication with CSRF protection
- Administrator and customer roles
- Customer directory with search, ordering, and pagination
- Customer detail pages
- Cloud-service registration and service history
- Service status transitions between active and suspended
- Transactional status history
- Role-based authorization and customer data isolation
- Go-based health checks
- PHP-based API consumption
- OpenAPI schema and authenticated Swagger UI
- Responsive Persian RTL interface
- Docker-based local and server deployment

This repository is intentionally limited to customer and service management. It does not claim to implement billing, payments, real VPS provisioning, ticketing, email/SMS delivery, or production monitoring.

## Architecture

| Layer | Responsibility | Technology |
| --- | --- | --- |
| Frontend | Persian RTL application, role-based navigation, forms, data fetching | Next.js, TypeScript, TanStack Query |
| Backend | Authentication, authorization, business rules, API | Django, Django REST Framework |
| Database | Durable relational persistence and transactional history | PostgreSQL |
| Health service | Independent liveness and authorized service-status checks | Go |
| API consumer | Server-side customer/service view and status mutation | PHP |
| Edge | Single-origin routing and TLS termination | Caddy |
| Packaging | Reproducible local and preview environments | Docker Compose |

The backend is the source of truth for identity, authorization, customer ownership, service state, and status history. The Go and PHP services do not replace backend authorization.

## Try the hosted preview

The HTTPS URL is preferred when the network permits it:

- [HTTPS preview](https://cloudcrm.45.11.186.199.sslip.io/login)

A mobile/VPN-compatible HTTP fallback is also available for this synthetic demo:

- [HTTP preview](http://cloudcrm.45.11.186.199.sslip.io/login)

### Hosted demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@example.test` | Provided with the private preview handoff |
| Customer 1 | `customer1@example.test` | The same preview demo password |
| Customer 2 | `customer2@example.test` | The same preview demo password |

The preview contains synthetic data only. Do not enter real customer information.

## Authentication and account provisioning

There is currently no public sign-up page or self-registration endpoint.

This is intentional for the interview scope: customer accounts are provisioned by the system owner, rather than allowing unrestricted account creation. The demo seed creates:

- One administrator account
- Two customer accounts
- Customer records linked to those accounts
- Active and suspended services
- A customer record without a service

For a real product, self-registration would require an explicit product decision covering email verification, password policy, account activation, abuse prevention, duplicate ownership, consent, and recovery. It should not be added as an unreviewed shortcut.

## Run locally with one command

Prerequisite: install Docker Desktop with Docker Compose enabled.

From a terminal, run:

```bash
git clone https://github.com/AshkaanGiveki/cloud-customer-platform.git && cd cloud-customer-platform && docker compose up --build
```

Then open:

- http://localhost:8080/login

The first startup builds the images, runs migrations, and creates synthetic demo data.

### Local demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@example.test` | `local-demo-change-me` |
| Customer 1 | `customer1@example.test` | `local-demo-change-me` |
| Customer 2 | `customer2@example.test` | `local-demo-change-me` |

These credentials are for a fresh local demo only. Existing accounts are not overwritten by subsequent seed runs.

To stop the environment:

```bash
docker compose down
```

To remove the local database volume and recreate the demo from scratch:

```bash
docker compose down -v && docker compose up --build
```

The `-v` option is destructive for the local demo database and should not be used against a database containing data that must be preserved.

## Important local routes

| Route | Purpose |
| --- | --- |
| `/login` | Authentication |
| `/customers` | Administrator customer directory |
| `/customers/:id` | Customer detail and services |
| `/services` | Administrator service directory |
| `/system-health` | Administrator-only service health view |
| `/api/v1/schema.json` | Authenticated OpenAPI JSON |
| `/api/v1/docs/` | Authenticated Swagger UI |
| `/health` | Go liveness endpoint |
| `/php/?id=1` | PHP customer/service view |

## API and security

The API is versioned under `/api/v1/` and uses Django session authentication.

Implemented controls include:

- HttpOnly session cookies
- CSRF cookie/header protection for state-changing requests
- Role and object-level authorization
- Customer isolation at the queryset/API layer
- Transactional status changes and history writes
- Login throttling after repeated failures
- Request correlation through `X-Request-ID`
- Structured API error metadata
- PostgreSQL foreign keys, constraints, and protected deletion behavior
- No credentials or real customer data committed to the repository

The complete API contract is documented in [docs/api.md](docs/api.md).

## Verification

The CI pipeline validates:

- Django tests on SQLite and PostgreSQL
- Concurrent service-status updates
- OpenAPI generation and validation
- Frontend tests and production build
- Go unit tests
- PHP syntax
- Docker Compose startup
- Authenticated integration smoke tests

Run the main checks locally when the relevant toolchains are installed:

```bash
cd backend && DJANGO_SETTINGS_MODULE=config.test_settings python manage.py test core.tests
cd ../health-service && go test ./...
cd ../frontend && npm ci && npm test && npm run build
```

## Documentation

- [Architecture](docs/architecture.md)
- [Database design](docs/database.md)
- [API contract](docs/api.md)
- [Technical decisions](docs/decisions.md)
- [Operational runbook](docs/runbook.md)
- [Acceptance checklist](PROJECT_CHECKLIST.md)

## AI-assisted development disclosure

AI tools were used for analysis, implementation assistance, test drafting, documentation drafting, and review support. The developer remains responsible for architecture decisions, security review, test execution, debugging, and being able to explain every submitted component.

## Current limitations

This repository is an interview project and preview deployment. The following items require additional product or production decisions before a real release:

- Public self-registration and account recovery
- Shared distributed rate-limit storage
- Full browser E2E coverage
- Formal accessibility audit
- Load testing
- Backup and restore procedures
- Production observability and alerting
- Final CSP and infrastructure hardening

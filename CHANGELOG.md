# Changelog - Sistema de Cotação Inteligente

All notable changes to this project will be documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [v2.1.0-shield] - 2026-12-16

### Added
- **Health Check Endpoint**: Implemented standardized `/api/health` Next.js App Router route for uptime and readiness probes.
- **Test Automation Integration**: Added `"test": "npx tsx test-sync-resilience.ts"` to `package.json` for standardized local and CI execution.
- **Repository Governance**: Added `SECURITY.md`, `CONTRIBUTING.md`, `.github/CODEOWNERS`, `PULL_REQUEST_TEMPLATE.md`, and issue templates.
- **Permanent Engineering Directives**: Documented development standards and Next.js guidelines in `AGENTS.md`.

## [v2.0.0-shield] - 2026-12-16

### Added
- **Edge Security Middleware**: Next.js Edge JWT verification protecting all `/admin/*` and administrative API endpoints.
- **Secure Cookie Policy**: Enforced `HttpOnly`, `Secure`, and `SameSite=Strict` flags on all session and authentication cookies.
- **Public DTO Sanitization**: Automatic masking of proprietary internal pricing logic, commission rates, and raw cost structures in public customer quote payloads.
- **Sync Engine Resilience**: Exponential backoff and retry mechanisms for Central Platform synchronization, verified by automated test suite (`test-sync-resilience.ts`).
- **Container Hardening**: Dockerfile updated with non-root execution (`USER nextjs / UID 1001`), native healthcheck endpoint (`/api/health`), and resource allocations.
- **CI/CD Quality Gate**: Automated GitHub Actions CI workflow (`.github/workflows/ci.yml`) and Dependabot monitoring.

### Changed
- Sanitized environment variable configuration and added strictly typed `.env.example` template.
- Hardened shipping calculation validation against central management API.

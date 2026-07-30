# Unified Integration Hub — Multi-CRM Sync Platform

A middleware integration hub that keeps leads in sync across **Salesforce**, **Zoho CRM**, and **HubSpot**. It normalizes each provider's payload into one canonical schema, pushes changes bi-directionally, and gives ops visibility into every sync via an audit trail, a retry queue, and a field-mapping UI.

## Problem

Sales teams were manually re-entering leads across three disconnected CRMs. That produced ~20% duplicate records and delayed follow-ups because reps didn't know a lead had already been touched in another system.

## Solution

A Node.js/Express middleware hub that:

- Authenticates against Salesforce, Zoho, and HubSpot via OAuth 2.0, with automatic token refresh
- Normalizes each provider's lead payload into one canonical `UnifiedLead` schema
- Accepts inbound webhooks from each CRM and fans changes out to the others
- De-duplicates and syncs bi-directionally, so a lead created in any CRM appears in the others within seconds
- Queues failed syncs for retry with exponential backoff, and moves permanently failed jobs to a dead-letter queue for manual review
- Enforces per-provider rate limits (each CRM has its own API quota) with a token-bucket throttle
- Guarantees idempotent writes via client-supplied idempotency keys, so retried webhooks/requests never double-create a record
- Records every sync attempt (payload, mapping used, result) to an audit log
- Exposes a field-mapping UI so ops can change how a source field maps to the canonical schema without a deploy

## Architecture

```
                     ┌─────────────────────────────────────────┐
                     │              Integration Hub              │
                     │                                           │
  Salesforce  ◄──────┤  Connectors  →  Normalizer  →  Sync Core │──────►  Zoho
  Zoho        ◄──────┤       ▲              │              │    │──────►  HubSpot
  HubSpot     ◄──────┤       │              ▼              ▼    │──────►  Salesforce
                     │  OAuth/Token    UnifiedLead     Retry Queue│
                     │   Refresh         Schema        + DLQ (BullMQ)
                     │                                    │      │
                     │                              Audit Log (Mongo)
                     │                              Canonical DB (Postgres)
                     └─────────────────────────────────────────┘
                                       ▲
                                       │ REST API
                                       ▼
                              React Field-Mapping UI
```

- **Connectors** (`backend/src/connectors`) — one per CRM, each implementing a shared `CrmConnector` interface: `authenticate`, `refreshToken`, `fetchLead`, `upsertLead`, `verifyWebhook`, `parseWebhook`.
- **Normalizer** (`backend/src/schema/mappers`) — turns a provider-specific payload into a `UnifiedLead`, using the field mapping stored in Postgres so it's editable at runtime.
- **Sync Core** (`backend/src/services/syncService.ts`) — decides where a change needs to propagate, calls the right connectors, and enqueues retries on failure.
- **Retry Queue / DLQ** (`backend/src/queue`) — BullMQ + Redis. Exponential backoff, capped attempts, dead-letter queue for anything that keeps failing.
- **Idempotency** (`backend/src/middleware/idempotency.ts`) — every write request carries an `Idempotency-Key` header; the hub caches the response in Redis and replays it on retry instead of re-executing the write.
- **Audit Log** (`backend/src/services/auditService.ts`) — every inbound webhook, outbound sync, and mapping change is written to MongoDB for traceability.
- **Mock CRMs** (`backend/src/mockCrm`) — lightweight stand-ins for Salesforce/Zoho/HubSpot's REST + webhook behavior so the whole pipeline can be exercised locally without live sandbox accounts. Swap in real base URLs and credentials via `.env` to point at production APIs.

## Tech stack

Node.js, Express, TypeScript, React, PostgreSQL (Prisma), MongoDB (Mongoose), Redis, BullMQ, JWT, OAuth 2.0, Docker Compose, Jest.

## Running it locally

```bash
cp .env.example .env
docker compose up --build
```

This starts Postgres, MongoDB, Redis, the three mock CRM servers, the backend API (`:4000`), and the frontend (`:5173`).

Run the migrations and seed a default field mapping + user:

```bash
docker compose exec backend npx prisma migrate deploy
docker compose exec backend npm run seed
```

Log in to the UI at `http://localhost:5173` with the seeded credentials printed by the seed script.

## Tests

```bash
cd backend && npm test
```

## Repo layout

```
backend/    Express API, connectors, sync engine, queue, Prisma schema
frontend/   React field-mapping + monitoring UI
docker-compose.yml
```

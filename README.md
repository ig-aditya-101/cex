# CEX

The Express backend lives in `apps/api`. It imports the Prisma client from `@cex/db` and the Redis client from `@cex/redis`. Run these commands from the repository root with Bun 1.3.14.

## Local setup

1. Install dependencies with `bun install`.
2. Set `DATABASE_URL`, `REDIS_URL`, and `JWT_SECRET` in `apps/api/.env`. The database and Redis must be reachable.
3. Run `bun run dev` to start the API on port 3000 with automatic restarts.

## Workspace commands

- `bun run start` starts the API without watching for changes.
- `bun run check-types` runs TypeScript checks for the API and both shared packages.
- `bun run db:generate` generates the Prisma client under `packages/db/generated/prisma`. Turbo runs this task before development, startup, and type checking. It does not apply migrations.
- `bun run --cwd packages/db prisma validate` validates the Prisma schema in the shared database workspace.

## Order flow

```text
                  FRONTEND
                      |
                      |
                 HTTP REQUEST
                      |
                      v
                EXPRESS API
                      |
                      v
               AUTHENTICATION
                      |
                      v
                VALIDATION
                      |
                      v
             BALANCE RESERVATION
                      |
                      v
                 POSTGRESQL
                      |
                      v
                 ORDER CREATED
                      |
                      v
                MATCHING ENGINE
                      |
                      |
                REDIS ORDER BOOK
                      |
               ----------------
               |              |
               v              v
             BIDS            ASKS
               |              |
               ----------------
                      |
                      v
                 FIND MATCHES
                      |
                      v
                TRADE EXECUTION
                      |
                      v
                 POSTGRESQL
                      |
               ----------------
               |       |      |
               v       v      v
             ORDER   TRADE  LEDGER
                      |
                      v
                 REDIS UPDATE
                      |
                      v
                  WEBSOCKET
                      |
                      v
                   FRONTEND
```

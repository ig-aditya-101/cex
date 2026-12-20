# cex

To install dependencies:

```bash
bun install
```

To run:

```bash
bun run index.ts
```

This project was created using `bun init` in bun v1.3.14. [Bun](https://bun.com) is a fast all-in-one JavaScript runtime.


architecture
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

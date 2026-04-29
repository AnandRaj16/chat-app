# chat-app

## Run locally

### 1. Install dependencies

From the repo root:

```bash
cd apps/server   && bun install
cd ../frontend   && bun install
```

### 2. Start the WebSocket server

```bash
cd apps/server
bun run run index.ts
```

You should see:

```
Server listening on :8080 (HTTP + WebSocket upgrade)
```

The server runs on `ws://localhost:8080`. `GET /` and `GET /health` both return `200 ok` for healthchecks.

### 3. Start the frontend

In a second terminal:

```bash
cd apps/frontend
bun dev
```

Next prints:

```
- Local:         http://localhost:3000
- Network:       http://<your-lan-ip>:3000
```

Open `http://localhost:3000`. You'll land on the join screen.

### 4. Try it

1. Click **Create New Room** — generates a code like `Q4XKM7`.
2. Enter a name → **Join Room**.
3. Open the same URL in a **second browser window** (Incognito works as a separate "user"), enter a different name, paste the same code, **Join Room**.
4. Send messages — both windows see them in real time.

To test from another device on the same Wi-Fi, share the **Network** URL Next printed (`http://<your-lan-ip>:3000`). The frontend auto-derives the WebSocket URL from the page host, so no env config is needed for LAN.

---

## Available scripts

### `apps/server`

| Command            | What it does                              |
| ------------------ | ----------------------------------------- |
| `bun run dev`      | Start the server with file-watch reload   |
| `bun run start`    | Start the server once (used in prod)      |
| `bun run load-test`| Spawn 10 fake clients in one room and verify every broadcast is received |

Configurable load-test (defaults: 10 clients × 3 messages each):

```bash
N=25 MESSAGES_PER_USER=5 ROOM=stress bun run load-test
```

### `apps/frontend`

| Command           | What it does                  |
| ----------------- | ----------------------------- |
| `bun dev`         | Start Next dev server         |
| `bun run build`   | Production build              |
| `bun run start`   | Serve the production build    |
| `bun run lint`    | ESLint                        |
| `bun run typecheck` | `tsc --noEmit`              |

---

## Environment variables

The frontend supports two optional env vars (see `apps/frontend/.env.example`):

| Variable               | Default                               | When to set                                             |
| ---------------------- | ------------------------------------- | ------------------------------------------------------- |
| `NEXT_PUBLIC_WS_URL`   | derived from `window.location.hostname` | Production / cross-origin (frontend and server on different hosts). Must be `wss://` if the page is served over HTTPS. |
| `NEXT_PUBLIC_WS_PORT`  | `8080`                                | If you run the server on a different port locally.      |

The server respects `process.env.PORT` (used by Railway / Render / Fly), falling back to `8080`.

---

## Deploying

See [`DEPLOY.md`](./DEPLOY.md) for step-by-step Railway instructions (deploys both apps as separate services from this monorepo).

---

## Known limitations

- **Single replica only.** Server state (`allSockets`) is in-memory; do not horizontally scale without adding a Redis/NATS pub/sub layer.
- **No persistence.** Messages and rooms vanish on server restart.
- **No auth / rate limit.** Anyone with the URL can join any room they know the code for.

These are intentional for a small ephemeral chat.

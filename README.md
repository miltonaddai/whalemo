# WhaleMo

Monorepo for WhaleMo.

| Folder | What it is |
| --- | --- |
| `nodex/` | Frontend (Vite + React) |
| `nodex-backend/` | API (Express) and alpha worker |

Each app keeps its own `package.json` and lockfile, so it builds and deploys on its own.

## Setup

```sh
npm run install:all
cp nodex/.env.example nodex/.env
cp nodex-backend/.env.example nodex-backend/.env
```

## Common commands (from the repo root)

| Command | Does |
| --- | --- |
| `npm run dev:api` | API on http://localhost:3001 |
| `npm run dev:web` | Frontend dev server (proxies `/api` to the API) |
| `npm run worker` | Run the alpha worker |
| `npm run build` | Build both apps |
| `npm test` | Backend tests |
| `npm run lint` | Frontend lint |

## Deploying

Set each service's root directory to its folder:

- Railway API: root `nodex-backend`, config file `nodex-backend/railway-api.toml`
- Railway worker: root `nodex-backend`, config file `nodex-backend/railway-worker.toml`
- Frontend host: root `nodex`

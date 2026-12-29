// Runs the API and the frontend together: npm run dev. Ctrl+C stops both.
//
// The API gets its settings from nodex-backend/.env and .env.local (.env.local wins; variables
// already set in the shell win over both). The worker is not started: npm run worker.

import { spawn, spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import net from 'node:net'
import path from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { parseEnv } from 'node:util'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const api = path.join(root, 'nodex-backend')
const web = path.join(root, 'nodex')
const tsx = path.join(api, 'node_modules/tsx/dist/cli.mjs')
const vite = path.join(web, 'node_modules/vite/bin/vite.js')

if (!existsSync(tsx) || !existsSync(vite)) {
  console.error('Dependencies are missing. Run: npm run install:all')
  process.exit(1)
}

const readEnv = (file) => (existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {})
const settings = { ...readEnv(path.join(api, '.env')), ...readEnv(path.join(api, '.env.local')), ...process.env }

const isFree = (port) =>
  new Promise((resolve) => {
    const server = net.createServer()
    server.once('error', () => resolve(false))
    server.listen(port, () => server.close(() => resolve(true)))
  })

const wanted = Number(settings.PORT) || 3001
let port = wanted
while (!(await isFree(port))) {
  if (++port > wanted + 20) {
    console.error(`No free port for the API between ${wanted} and ${port - 1}.`)
    process.exit(1)
  }
}
if (port !== wanted) console.log(`Port ${wanted} is in use, so the API will use ${port}.`)

// Same rule as nodex-backend/src/services/demo-auth.ts, so both halves agree on how sign-in works.
const demo =
  settings.DEMO_MODE === 'true' || (settings.DEMO_MODE !== 'false' && !(settings.SUPABASE_URL && settings.SUPABASE_ANON_KEY))

const children = []
let stopping = false

function stop(code) {
  if (stopping) return
  stopping = true
  for (const child of children) {
    if (child.exitCode !== null) continue
    // On Windows, killing tsx alone would leave the server it started running.
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
    else child.kill('SIGTERM')
  }
  process.exit(code)
}

function start(name, color, cwd, args, env) {
  const child = spawn(process.execPath, args, {
    cwd,
    env: { FORCE_COLOR: '1', ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  children.push(child)
  for (const stream of [child.stdout, child.stderr]) {
    createInterface({ input: stream }).on('line', (line) => console.log(`\x1b[${color}m[${name}]\x1b[0m ${line}`))
  }
  child.on('exit', (code) => {
    if (!stopping) console.error(`[${name}] stopped, so the other one is being stopped too.`)
    stop(code ?? 1)
  })
}

process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))

start('api', 36, api, [tsx, 'watch', 'src/index.ts'], {
  ...settings,
  PORT: String(port),
  NODE_ENV: 'development',
  FRONTEND_URL: 'http://localhost:5173',
  // Never point the live Telegram bot's webhook at anything from a local run.
  API_PUBLIC_URL: '',
})
start('web', 35, web, [vite], {
  ...process.env,
  API_PORT: String(port),
  VITE_DEMO_MODE: String(demo),
  VITE_SUBSCRIPTIONS_ENABLED: String(settings.SUBSCRIPTIONS_ENABLED === 'true'),
})

/// <reference types="@cloudflare/workers-types" />
// Cloudflare Worker: 画面（静的ファイル）の配信と、D1 に台帳データを保存する API

export interface Env {
  DB: D1Database
  ASSETS: Fetcher
  /** 設定するとサイト全体に Basic 認証がかかる（wrangler secret put BASIC_AUTH_PASS） */
  BASIC_AUTH_USER?: string
  BASIC_AUTH_PASS?: string
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })

function timingSafeEqual(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a)
  const eb = new TextEncoder().encode(b)
  if (ea.length !== eb.length) return false
  let diff = 0
  for (let i = 0; i < ea.length; i++) diff |= ea[i] ^ eb[i]
  return diff === 0
}

function authorized(req: Request, env: Env): boolean {
  if (!env.BASIC_AUTH_PASS) return true
  const h = req.headers.get('authorization') ?? ''
  if (!h.startsWith('Basic ')) return false
  let decoded = ''
  try {
    decoded = new TextDecoder().decode(Uint8Array.from(atob(h.slice(6)), (c) => c.charCodeAt(0)))
  } catch {
    return false
  }
  const i = decoded.indexOf(':')
  if (i < 0) return false
  const user = decoded.slice(0, i)
  const pass = decoded.slice(i + 1)
  return timingSafeEqual(user, env.BASIC_AUTH_USER ?? 'admin') && timingSafeEqual(pass, env.BASIC_AUTH_PASS)
}

interface Row {
  data: string
  version: number
  updated_at: string
}

const MAX_BYTES = 5 * 1024 * 1024

async function handleApi(req: Request, env: Env, path: string): Promise<Response> {
  if (path === '/api/health') return json({ ok: true })
  if (path !== '/api/ledger') return json({ error: 'not_found' }, 404)

  if (req.method === 'GET') {
    const row = await env.DB.prepare('SELECT data, version, updated_at FROM ledger WHERE id = 1').first<Row>()
    if (!row) return json({ data: null, version: 0, updatedAt: null })
    return json({ data: JSON.parse(row.data), version: row.version, updatedAt: row.updated_at })
  }

  if (req.method === 'PUT') {
    const text = await req.text()
    if (text.length > MAX_BYTES) return json({ error: 'too_large' }, 413)
    let body: { data?: { version?: number; projects?: unknown }; baseVersion?: number }
    try {
      body = JSON.parse(text)
    } catch {
      return json({ error: 'invalid_json' }, 400)
    }
    const data = body.data
    if (!data || data.version !== 1 || !Array.isArray(data.projects) || typeof body.baseVersion !== 'number') {
      return json({ error: 'invalid_body' }, 400)
    }
    const now = new Date().toISOString()
    const next = body.baseVersion + 1
    const payload = JSON.stringify(data)
    // 楽観的排他: baseVersion が現在の版と一致するときだけ更新する
    const res =
      body.baseVersion === 0
        ? await env.DB.prepare('INSERT OR IGNORE INTO ledger (id, data, version, updated_at) VALUES (1, ?, 1, ?)').bind(payload, now).run()
        : await env.DB.prepare('UPDATE ledger SET data = ?, version = ?, updated_at = ? WHERE id = 1 AND version = ?')
            .bind(payload, next, now, body.baseVersion)
            .run()
    if (res.meta.changes === 0) {
      const row = await env.DB.prepare('SELECT data, version, updated_at FROM ledger WHERE id = 1').first<Row>()
      return json({ error: 'conflict', data: row ? JSON.parse(row.data) : null, version: row?.version ?? 0, updatedAt: row?.updated_at ?? null }, 409)
    }
    return json({ version: next, updatedAt: now })
  }

  return json({ error: 'method_not_allowed' }, 405)
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    if (!authorized(req, env)) {
      return new Response('認証が必要です', { status: 401, headers: { 'www-authenticate': 'Basic realm="koji-ledger", charset="UTF-8"' } })
    }
    const url = new URL(req.url)
    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApi(req, env, url.pathname)
      } catch (e) {
        return json({ error: 'server_error', message: (e as Error).message }, 500)
      }
    }
    return env.ASSETS.fetch(req)
  },
} satisfies ExportedHandler<Env>

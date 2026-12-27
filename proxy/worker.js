// CORS proxy for the static GitHub Pages build. It adds CORS headers to:
//   /openmoof/firmware/<type>/latest|download|changelog -> https://api.openmoof.com/firmware/... (GET only)
//   /<path>                                   -> https://api.vanmoof-api.com/v8/<path> (sign-in)
// It only relays requests — it stores and logs nothing. Deploy: cd proxy && npx wrangler deploy
// Then set the repo variable VANMOOF_API_BASE to the Worker URL (with a trailing slash).
const UPSTREAM = 'https://api.vanmoof-api.com/v8/'
const FIRMWARE_UPSTREAM = 'https://api.openmoof.com/'

// Only the public firmware reads, never the rest of the back office.
const FIRMWARE_PATH = /^\/openmoof\/(firmware\/[\w-]+\/(?:latest|download|changelog))$/

const ALLOW_ORIGIN = '*'

function corsHeaders(request) {
  return {
    'Access-Control-Allow-Origin': ALLOW_ORIGIN,
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers':
      request.headers.get('Access-Control-Request-Headers') || 'Authorization,Api-Key,Content-Type,Accept',
    'Access-Control-Max-Age': '86400',
  }
}

function withCors(request, upstream) {
  const headers = new Headers(upstream.headers)
  for (const [k, v] of Object.entries(corsHeaders(request))) headers.set(k, v)
  return new Response(upstream.body, { status: upstream.status, headers })
}

async function firmware(request, pathname) {
  const path = FIRMWARE_PATH.exec(pathname)?.[1]
  if (!path) return withCors(request, new Response(null, { status: 404 }))
  if (request.method !== 'GET') return withCors(request, new Response(null, { status: 405 }))
  return withCors(request, await fetch(FIRMWARE_UPSTREAM + path, { headers: { 'User-Agent': 'openmoof flasher' } }))
}

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders(request) })
    const url = new URL(request.url)
    if (url.pathname.startsWith('/openmoof/')) return firmware(request, url.pathname)
    const target = UPSTREAM + url.pathname.replace(/^\//, '') + url.search
    const upstream = await fetch(target, {
      method: request.method,
      headers: request.headers,
      body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
    })
    return withCors(request, upstream)
  },
}

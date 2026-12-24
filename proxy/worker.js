// CORS proxy for the VanMoof API, so the static GitHub Pages build can sign in.
// It forwards GET/POST to https://api.vanmoof-api.com/v8/<path> and adds CORS headers.
// It only relays requests — it stores and logs nothing. Deploy: cd proxy && npx wrangler deploy
// Then set the repo variable VANMOOF_API_BASE to the Worker URL (with a trailing slash).
const UPSTREAM = 'https://api.vanmoof-api.com/v8/'

// ponytail: open CORS ('*'). Lock to your Pages origin here if you want to stop other sites reusing it.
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

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders(request) })
    const url = new URL(request.url)
    const target = UPSTREAM + url.pathname.replace(/^\//, '') + url.search
    const upstream = await fetch(target, {
      method: request.method,
      headers: request.headers,
      body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
    })
    const headers = new Headers(upstream.headers)
    for (const [k, v] of Object.entries(corsHeaders(request))) headers.set(k, v)
    return new Response(upstream.body, { status: upstream.status, headers })
  },
}

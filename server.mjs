// 정적 파일 서버. node server.mjs (PORT 기본 18830)
import { createServer } from 'node:http'; import { readFile, stat } from 'node:fs/promises'; import { join, normalize, extname } from 'node:path'; import { gzipSync } from 'node:zlib'; import { fileURLToPath } from 'node:url'
const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), 'public'), MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp' }, Z = new Map()
createServer(async (q, r) => {
  const h = { 'X-Robots-Tag': 'noindex, nofollow', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; base-uri 'none'; form-action 'none'" }
  try {
    if (q.method !== 'GET' && q.method !== 'HEAD') { r.writeHead(405, h); return r.end() }
    let p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p.endsWith('/')) p += 'index.html'
    const f = join(ROOT, p); if (!f.startsWith(ROOT + '/') || p.includes('/.')) throw 0
    const s = await stat(f); if (!s.isFile()) throw 0
    const e = extname(f), tag = `"${s.size.toString(36)}-${s.mtimeMs.toString(36)}"`; Object.assign(h, { 'Content-Type': MIME[e] || 'application/octet-stream', ETag: tag, 'Cache-Control': e === '.woff2' ? 'public, max-age=604800' : 'no-cache', Vary: 'Accept-Encoding' })
    if (q.headers['if-none-match'] === tag) { r.writeHead(304, h); return r.end() }
    let b = await readFile(f); if (e !== '.woff2' && /gzip/.test(q.headers['accept-encoding'] || '')) { if (!Z.has(f + tag)) Z.set(f + tag, gzipSync(b)); b = Z.get(f + tag); h['Content-Encoding'] = 'gzip' }
    h['Content-Length'] = b.length; r.writeHead(200, h); r.end(q.method === 'HEAD' ? undefined : b)
  } catch { r.writeHead(404, h); r.end('없는 주소입니다.') }
}).listen(+process.env.PORT || 18830, '127.0.0.1', function () { console.log('http://127.0.0.1:' + this.address().port) })

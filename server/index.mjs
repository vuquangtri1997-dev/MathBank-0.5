import { sharedState } from '../src/sharing.js'
import { initLibrary, library, sendFile } from './library.mjs'
import { initLearning, learn, suggestions } from './learning.mjs'
import { DatabaseSync } from 'node:sqlite'
import { createServer } from 'node:http'
import { mkdirSync, readFileSync, existsSync } from 'node:fs'
import { resolve, dirname, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { check, validate } from './core.mjs'
import { setupAuth, requireAccess } from './auth.mjs'
import { teacherView, changeBank } from './access.mjs'
import { initial } from './seed.mjs'
import { classify } from './model.mjs'
const root = dirname(dirname(fileURLToPath(import.meta.url)))
if (existsSync(resolve(root, '.env'))) process.loadEnvFile(resolve(root, '.env'))
const preview = process.argv.includes('--preview')
const host = preview ? '0.0.0.0' : '127.0.0.1'
const port = Number(process.env.PORT || 3000)
const dir = resolve(process.env.MATHBANK_DATA || resolve(root, 'data'))
mkdirSync(dir, { recursive: true, mode: 0o700 })
process.umask(0o077)
const db = new DatabaseSync(resolve(dir, 'mathbank.sqlite'))
db.exec(
  'CREATE TABLE IF NOT EXISTS workspaces (scope TEXT PRIMARY KEY, revision INTEGER, body TEXT)',
)
for (const scope of ['demo', 'main']) {
  db.prepare('INSERT OR IGNORE INTO workspaces VALUES (?,1,?)').run(
    scope,
    JSON.stringify(validate(initial(scope === 'demo'))),
  )
}
const access = setupAuth(db, dir, preview)
initLearning(db)
initLibrary(db)
const query = db.prepare('SELECT revision,body FROM workspaces WHERE scope=?')
const save = db.prepare(
  'UPDATE workspaces SET body=?,revision=revision+1 WHERE scope=? AND revision=?',
)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.gz': 'application/octet-stream',
  '.ttf': 'font/ttf',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
}
const ai = !!process.env.OPENAI_API_KEY && !preview
const handler = async (req, res) => {
  const json = (obj, status = 200) => {
    res.writeHead(status, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(obj))
  }
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self' https://*.chatgpt.com https://chatgpt.com",
  )
  try {
    const url = new URL(req.url, 'http://localhost')
    if (!preview && !['127.0.0.1:' + port, 'localhost:' + port].includes(req.headers.host))
      return json({ error: 'Hãy mở trang trên máy này.' }, 403)
    if (['/auth', '/accounts', '/api', '/tasks', '/practice', '/library'].includes(url.pathname)) {
      const path = url.pathname
      const isBank = path === '/api'
      const scope = url.searchParams.get('scope')
      let payload = null
      if (path !== '/auth') {
        const viewer = access.current(req)
        if (path === '/library' && req.method === 'POST') requireAccess(viewer.role === 'admin')
        if (isBank) requireAccess(viewer.role !== 'student')
        if (path === '/accounts') requireAccess(viewer.role === 'admin')
      }
      if (req.method === 'POST') {
        check(
          req.headers['content-type'] === 'application/json' && req.headers['x-mathbank'] === '1',
          'Yêu cầu không hợp lệ.',
        )
        if (!preview && req.headers.origin)
          check(req.headers.origin === 'http://' + req.headers.host)
        const maxSize =
          path === '/practice'
            ? 20 * 1024 * 1024
            : isBank
              ? 145 * 1024 * 1024
              : path === '/tasks' || path === '/library'
                ? 4 * 1024 * 1024
                : 8192
        let size = 0,
          chunks = []
        for await (const buf of req) {
          size += buf.length
          check(size <= maxSize, 'Dữ liệu gửi lên quá lớn, hãy chia nhỏ nội dung.')
          chunks.push(buf)
        }
        payload = JSON.parse(Buffer.concat(chunks))
        check(payload && typeof payload === 'object' && !Array.isArray(payload))
      } else check(req.method === 'GET')
      if (path === '/auth') return json(access.auth(req, payload))
      if (path === '/accounts') return json(access.accounts(req, payload))
      const user = access.current(req)
      if (path === '/practice') return json(learn(db, query, user, url, payload))
      if (path === '/tasks') {
        requireAccess(!url.searchParams.has('exam'))
        return json(learn(db, query, user, url, payload))
      }
      check(scope === 'main' || scope === 'demo')
      if (path === '/library') {
        if (!payload && url.searchParams.has('file'))
          return await sendFile(
            db,
            scope,
            user,
            url.searchParams.get('file'),
            res,
            () => access.current(req),
            url.searchParams.get('version'),
          )
        return json(library(db, query, scope, user, payload))
      }
      const admin = user.role === 'admin'
      if (payload) {
        const { revision, action, data } = payload
        const row = query.get(scope)
        const conflict = 'Kho đã thay đổi ở cửa sổ khác. Tải lại trang trước khi tiếp tục.'
        check(row.revision === revision, conflict)
        const state = JSON.parse(row.body)
        if (action === 'suggest') {
          requireAccess(user.role === 'teacher')
          return json({ result: suggestions(sharedState(state, user.role), data) })
        }
        if (action === 'classify') {
          requireAccess(admin)
          check(ai, 'Chưa bật AI trên máy chủ.')
          return json({ result: await classify(state.nodes, data) })
        }
        const next = changeBank(db, state, user, action, data)
        const body = JSON.stringify(next)
        check(
          Buffer.byteLength(body) <= 128 * 1024 * 1024,
          'Kho vượt 128 MiB nội dung đã trích xuất. Lần nhập này chưa được lưu. Hãy sao lưu trước khi sắp xếp lại kho.',
        )
        check(save.run(body, scope, revision).changes === 1, conflict)
      }
      const row = query.get(scope)
      const state = admin ? row.body : JSON.stringify(teacherView(JSON.parse(row.body), user))
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.write('{"state":')
      res.write(state)
      res.end(
        ',"revision":' +
          row.revision +
          ',"ai":' +
          (admin && ai) +
          ',"storageBytes":' +
          Buffer.byteLength(row.body) +
          ',"preview":' +
          preview +
          '}',
      )
      return
    }
    const path = url.pathname === '/' ? 'index.html' : url.pathname.slice(1)
    const type = types[extname(path)]
    if (req.method !== 'GET' || !type || !/^(assets\/)?[a-zA-Z0-9_.-]+$/.test(path))
      return json({}, 404)
    const loc = resolve(root, 'public', path)
    if (!existsSync(loc)) return json({}, 404)
    res.writeHead(200, { 'Content-Type': type })
    res.end(readFileSync(loc))
  } catch (err) {
    if (res.headersSent) return res.destroy()
    const generic =
      err.code === 'ERR_SQLITE_ERROR' || err instanceof SyntaxError || err instanceof TypeError
    json(
      { error: generic ? 'Dữ liệu không hợp lệ.' : err.message || 'Không thể thực hiện thao tác.' },
      err.status || 400,
    )
  }
}
createServer(handler)
  .on('error', (e) => {
    console.error(
      e.code === 'EADDRINUSE' ? 'Cổng đang được dùng. Thử PORT=3001 npm start' : e.message,
    )
    process.exitCode = 1
  })
  .listen(port, host, () =>
    console.log(`MathBank đang chạy tại http://127.0.0.1:${port} • Nhấn Control + C để dừng.`),
  )

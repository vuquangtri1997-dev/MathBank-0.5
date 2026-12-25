import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { check } from './core.mjs'
import { requireAccess } from './auth.mjs'
import {
  allowed,
  audiences,
  fileLimit,
  fileTypes,
  chunkSize,
  usable,
  audienceOf,
} from '../src/sharing.js'

export function initLibrary(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS attachments(
    id TEXT PRIMARY KEY, scope TEXT NOT NULL, owner TEXT NOT NULL, filename TEXT NOT NULL,
    size INTEGER NOT NULL, received INTEGER NOT NULL DEFAULT 0, touched INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS pieces(
    file TEXT REFERENCES attachments(id) ON DELETE CASCADE, position INTEGER, data BLOB NOT NULL, PRIMARY KEY(file,position));
    CREATE TABLE IF NOT EXISTS documents(
    id TEXT PRIMARY KEY, scope TEXT NOT NULL, title TEXT NOT NULL, grade TEXT NOT NULL, note TEXT NOT NULL,
    audience TEXT NOT NULL, file TEXT UNIQUE REFERENCES attachments(id), updated TEXT NOT NULL, version INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS docsByScope ON documents(scope,updated);`)
  sweep(db)
}
function sweep(db) {
  db.prepare(
    'DELETE FROM attachments WHERE touched<? AND NOT EXISTS (SELECT 1 FROM documents WHERE file=attachments.id)',
  ).run(Date.now() - 86400000)
}
const documentQuery = `SELECT d.*,a.filename,a.size FROM documents d
  LEFT JOIN attachments a ON d.file=a.id WHERE d.scope=?`
function getDoc(db, scope, id, role) {
  const doc = db.prepare(documentQuery + ' AND d.id=?').get(scope, id)
  requireAccess(doc && allowed(doc.audience, role), 404, 'Tài liệu không còn được chia sẻ.')
  return doc
}
export async function sendFile(db, scope, user, id, res, authorize, version) {
  const doc = getDoc(db, scope, id, user.role)
  requireAccess(
    !version || String(doc.version) === version,
    409,
    'Tài liệu đã được cập nhật. Hãy tải lại kho.',
  )
  requireAccess(doc.file, 404, 'Không có tệp đính kèm.')
  const read = db.prepare('SELECT data FROM pieces WHERE file=? AND position=?')
  res.writeHead(200, {
    'Content-Type': 'application/octet-stream',
    'Content-Length': doc.size,
    'Content-Disposition':
      "attachment; filename*=UTF-8''" + encodeURIComponent(doc.filename).replaceAll("'", '%27'),
  })
  for (let offset = 0; offset < doc.size; offset += chunkSize) {
    if (res.destroyed) return
    const current = authorize()
    requireAccess(
      current.id === user.id && getDoc(db, scope, id, current.role).version === doc.version,
    )
    const piece = read.get(doc.file, offset)
    if (!piece) throw Error('Tệp bị thiếu một phần.')
    if (!res.write(piece.data)) {
      const controller = new AbortController()
      const cancel = () => controller.abort()
      res.once('close', cancel)
      try {
        await once(res, 'drain', { signal: controller.signal })
      } finally {
        res.off('close', cancel)
      }
    }
  }
  res.end()
}
function upload(db, scope, user, token) {
  check(typeof token === 'string')
  const file = db
    .prepare(
      `SELECT * FROM attachments WHERE id=? AND scope=? AND owner=?
    AND NOT EXISTS (SELECT 1 FROM documents WHERE file=?)`,
    )
    .get(token, scope, user.id, token)
  requireAccess(file, 404, 'Phiên tải tệp không hợp lệ hoặc đã hết hạn.')
  return file
}
function write(db, scope, user, body) {
  const { action, id, title, note, grade, audience, token } = body
  if (action === 'begin') {
    sweep(db)
    const { filename, size } = body
    check(
      typeof filename === 'string' &&
        filename.length <= 240 &&
        !/[/\\\u0000-\u001f]/.test(filename) &&
        filename.includes('.') &&
        fileTypes.includes(filename.split('.').at(-1).toLowerCase()),
      'Dùng Word, PDF, PNG, JPG hoặc WebP.',
    )
    check(
      Number.isSafeInteger(size) && size > 0 && size <= fileLimit,
      'Tệp trống hoặc lớn hơn 2 GiB.',
    )
    const key = randomUUID()
    db.prepare(
      'INSERT INTO attachments(id,scope,owner,filename,size,touched) VALUES(?,?,?,?,?,?)',
    ).run(key, scope, user.id, filename, size, Date.now())
    return { token: key }
  }
  const file = token ? upload(db, scope, user, token) : null
  if (action === 'cancel') {
    check(file)
    db.prepare('DELETE FROM attachments WHERE id=?').run(token)
    return { ok: true }
  }
  if (action === 'chunk') {
    check(
      file &&
        file.received === body.position &&
        file.received < file.size &&
        typeof body.content === 'string',
      'Phần tệp sai thứ tự.',
    )
    const bytes = Buffer.from(body.content, 'base64')
    check(
      bytes.length === Math.min(chunkSize, file.size - file.received) &&
        bytes.toString('base64') === body.content,
      'Phần tệp chưa đầy đủ.',
    )
    db.prepare('INSERT INTO pieces VALUES(?,?,?)').run(token, file.received, bytes)
    db.prepare('UPDATE attachments SET received=received+?,touched=? WHERE id=?').run(
      bytes.length,
      Date.now(),
      token,
    )
    return { received: file.received + bytes.length }
  }
  check(action === 'save')
  const prev = id ? getDoc(db, scope, id, user.role) : null
  check(
    !prev || prev.version === body.version,
    'Tài liệu đã thay đổi. Hãy tải lại kho trước khi chỉnh sửa.',
  )
  check(typeof title === 'string' && title.trim() && title.length <= 180, 'Nhập tên tài liệu.')
  check(
    typeof note === 'string' &&
      note.length <= 20000 &&
      typeof grade === 'string' &&
      /^(g(6|7|8|9|10|11|12))?$/.test(grade),
  )
  check(typeof audience === 'string' && Object.hasOwn(audiences, audience))
  check(audience === 'private' || body.rights === true, 'Cần xác nhận quyền chia sẻ tài liệu.')
  check(!file || file.size === file.received, 'Tệp chưa tải xong.')
  const attachment = file?.id || (body.detach ? null : prev?.file) || null
  check(attachment || note.trim(), 'Cần nội dung hoặc một tệp đính kèm.')
  const docId = prev?.id || randomUUID()
  const now = new Date().toISOString()
  if (prev) {
    db.prepare(
      'UPDATE documents SET title=?,grade=?,note=?,audience=?,file=?,updated=?,version=version+1 WHERE id=?',
    ).run(title.trim(), grade, note.trim(), audience, attachment, now, docId)
    if (prev.file && prev.file !== attachment)
      db.prepare('DELETE FROM attachments WHERE id=?').run(prev.file)
  } else {
    db.prepare('INSERT INTO documents VALUES(?,?,?,?,?,?,?,?,1)').run(
      docId,
      scope,
      title.trim(),
      grade,
      note.trim(),
      audience,
      attachment,
      now,
    )
  }
  return { id: docId }
}
export function library(db, query, scope, user, body) {
  if (body) {
    requireAccess(user.role === 'admin')
    db.exec('BEGIN IMMEDIATE')
    try {
      const result = write(db, scope, user, body)
      db.exec('COMMIT')
      return result
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
  const role = user.role
  const documents = db
    .prepare(documentQuery + ' ORDER BY d.updated DESC')
    .all(scope)
    .filter((d) => allowed(d.audience, role))
    .map(({ file, audience, ...doc }) => (role === 'admin' ? { ...doc, audience } : doc))
  const { body: state, revision } = query.get(scope)
  const s = JSON.parse(state)
  const questions = s.questions
    .filter((q) => usable(q, scope, role))
    .map((q) => ({
      id: q.id,
      text: q.text,
      options: q.options,
      type: q.type,
      level: q.level,
      node: q.node,
      ...(role === 'admin' ? { audience: audienceOf(q, scope) } : {}),
      ...(role !== 'student' ? { answer: q.answer, solution: q.solution } : {}),
    }))
  return {
    documents,
    questions,
    revision,
    nodes: s.nodes.map(({ id, name, parent }) => ({ id, name, parent })),
  }
}

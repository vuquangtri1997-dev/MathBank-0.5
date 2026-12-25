// Tiện ích bàn giao MathBank 0.5.0, chạy độc lập bằng Node.js 24+.
// Không khởi động ứng dụng, không nạp .env, không tạo kho mới khi gõ sai đường dẫn.
import { DatabaseSync, backup } from 'node:sqlite'
import { createHash } from 'node:crypto'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  writeFileSync,
  statSync,
  createReadStream,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { homedir } from 'node:os'
import { validate } from '../server/core.mjs'

process.umask(0o077)
const scopes = ['main', 'demo']
const dbName = 'mathbank.sqlite'
const jsonName = (scope) => 'MathBank-' + scope + '.json'
const list = [dbName, ...scopes.map(jsonName), 'thong-tin.txt']

const save = (folder, name, data) =>
  writeFileSync(join(folder, name), data, { flag: 'wx', mode: 0o600 })
async function manifest(folder) {
  const lines = []
  for (const name of list) {
    const hash = createHash('sha256')
    for await (const chunk of createReadStream(join(folder, name))) hash.update(chunk)
    lines.push(hash.digest('hex') + '  ' + name)
  }
  return lines.join('\n') + '\n'
}

function inspect(folder, exporting = false) {
  const db = new DatabaseSync(join(folder, dbName), { readOnly: true })
  const summary = []
  try {
    db.exec('PRAGMA trusted_schema = OFF')
    const check = db.prepare('PRAGMA integrity_check').all()
    if (check.length !== 1 || check[0].integrity_check !== 'ok')
      throw Error('Kiểm tra SQLite thất bại.')
    const keys = db.prepare('SELECT scope FROM workspaces').all()
    if (keys.length !== 2 || !keys.every((r) => scopes.includes(r.scope)))
      throw Error('Cần đúng hai kho main và demo của MathBank.')
    if (db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='accounts'").get()) {
      if (db.prepare('PRAGMA foreign_key_check').get())
        throw Error('Liên kết bài làm không hợp lệ.')
      const counts = db.prepare('SELECT role,COUNT(*) AS n FROM accounts GROUP BY role').all()
      const tasks = db
        .prepare('SELECT COUNT(*) AS n,COUNT(submitted) AS done FROM assignments')
        .get()
      const privateCount = db
        .prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='practice'")
        .get()
        ? db.prepare('SELECT COUNT(*) AS n FROM practice').get().n
        : 0
      summary.push(
        'Tài khoản ' +
          counts.map((r) => r.role + '=' + r.n).join(', ') +
          ' | Bài lưu trữ từ phiên bản cũ ' +
          (tasks.n - privateCount) +
          ' | Tự luyện ' +
          privateCount +
          ' | Tổng đã nộp ' +
          tasks.done,
      )
    }
    if (db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='documents'").get()) {
      const counts = db
        .prepare(
          'SELECT COUNT(*) AS n,COUNT(d.file) AS files,COALESCE(SUM(a.size),0) AS bytes FROM documents d LEFT JOIN attachments a ON d.file=a.id',
        )
        .get()
      const broken = db
        .prepare(
          `SELECT 1 FROM documents d JOIN attachments a ON d.file=a.id WHERE d.scope<>a.scope
        OR a.size<>a.received OR a.size<>(SELECT COALESCE(SUM(length(data)),0) FROM pieces WHERE file=a.id)
        OR EXISTS(SELECT 1 FROM pieces WHERE file=a.id AND (position<0 OR position%1048576<>0 OR length(data)<>min(1048576,a.size-position))) LIMIT 1`,
        )
        .get()
      if (broken) throw Error('Tệp trong kho chung thiếu dữ liệu.')
      summary.push(
        'Kho chung | ' +
          counts.n +
          ' tài liệu | ' +
          counts.files +
          ' tệp | ' +
          counts.bytes +
          ' byte',
      )
    }
    for (const scope of scopes) {
      const { revision, body } = db
        .prepare('SELECT revision,body FROM workspaces WHERE scope=?')
        .get(scope)
      const state = validate(JSON.parse(body))
      if (state.scope !== scope) throw Error('Sai tên kho ' + scope)
      if (exporting) save(folder, jsonName(scope), body)
      else if (readFileSync(join(folder, jsonName(scope)), 'utf8') !== body)
        throw Error('JSON không khớp với SQLite cho kho ' + scope)
      const counts = ['approved', 'draft', 'blocked', 'trash'].map(
        (k) => k + '=' + state.questions.filter((q) => q.state === k).length,
      )
      summary.push(
        `${scope} | revision ${revision} | ${state.nodes.length} thư mục | ${state.questions.length} câu (${counts.join(', ')}) | ${state.matrices.length} ma trận | ${state.exams.length} đề`,
      )
    }
  } finally {
    db.close()
  }
  return summary
}
async function verify(folder) {
  if (readFileSync(join(folder, 'SHA256SUMS.txt'), 'utf8') !== (await manifest(folder)))
    throw Error('Giá trị SHA-256 không khớp. Hãy giữ nguyên bản đang dùng và kiểm tra lại bản sao.')
  console.log(inspect(folder).join('\n'))
  console.log('Đã kiểm tra SQLite, hai JSON và SHA-256 trong ' + folder)
}

async function main() {
  const [arg, path] = process.argv.slice(2)
  if (arg === '--kiem-tra' && path) return verify(resolve(path))
  if (!arg || arg.startsWith('--'))
    throw Error(
      'Dùng node tools/sao-luu.mjs "/đường/dẫn/data/mathbank.sqlite" hoặc node tools/sao-luu.mjs --kiem-tra "/thư/mục/bản/sao"',
    )
  const source = realpathSync(arg)
  if (!statSync(source).isFile()) throw Error('Hãy chọn tệp mathbank.sqlite.')
  const target = resolve(path || join(homedir(), 'MathBank-Backups'))
  mkdirSync(target, { recursive: true, mode: 0o700 })
  const now = new Date().toISOString()
  const output = mkdtempSync(join(target, 'MathBank-' + now.slice(0, 19).replace(/:/g, '-') + 'Z-'))
  console.log('Thư mục mới ' + output)
  const db = new DatabaseSync(source, { readOnly: true })
  try {
    await backup(db, join(output, dbName))
  } finally {
    db.close()
  }
  const summary = inspect(output, true)
  save(
    output,
    'thong-tin.txt',
    [
      'BẢN SAO RIÊNG CỦA MATHBANK • ' + now,
      'Định dạng dữ liệu 1. Bản sao không mã hóa, hãy bảo quản ở nơi riêng tư.',
      'SQLite giữ cả hai kho, tài liệu đã đăng kèm tệp, tài khoản và bài làm. Hãy giữ kín.',
      'Hai JSON chỉ khôi phục câu, quyền xem câu, cây, ma trận và đề. Mật khẩu tạm ban đầu cần bảo quản riêng đến khi đã đổi.',
      'Khôi phục sẽ thay toàn bộ kho đích. Hãy đối chiếu số câu và thử trên bản sao trước.',
      'Tệp nguồn chỉ dùng tách câu hoặc đọc đề mẫu, biến môi trường và khóa API cần lưu riêng.',
      ...summary,
      '',
    ].join('\n'),
  )
  save(output, 'SHA256SUMS.txt', await manifest(output))
  await verify(output)
}
main().catch((err) => {
  console.error('Chưa xác minh được bản sao. ' + err.message)
  process.exitCode = 1
})

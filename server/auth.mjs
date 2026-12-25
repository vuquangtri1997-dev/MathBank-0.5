import { randomBytes, randomUUID, scryptSync, timingSafeEqual, createHash } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { check } from './core.mjs'

export function requireAccess(
  ok,
  status = 403,
  message = 'Tài khoản không có quyền thực hiện thao tác này.',
) {
  if (!ok) throw Object.assign(new Error(message), { status })
}
const temporary = () => randomBytes(16).toString('base64url')
const digest = (token) => createHash('sha256').update(token).digest('hex')
const derive = (password, salt) =>
  scryptSync(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 })
const hash = (password) => {
  const salt = temporary()
  return salt + ':' + derive(password, salt).toString('hex')
}
const matches = (password, encoded) => {
  const [salt, value] = encoded.split(':')
  return timingSafeEqual(derive(password, salt), Buffer.from(value, 'hex'))
}
const normalize = (x) =>
  String(x || '')
    .trim()
    .toLowerCase()
const safe = ({ id, username, name, role, locked, mustChange }) => ({
  id,
  username,
  name,
  role,
  locked: !!locked,
  mustChange: !!mustChange,
})
export function setupAuth(db, dir, preview) {
  db.exec(`PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin','teacher','student')),
    passwordHash TEXT NOT NULL, mustChange INTEGER NOT NULL DEFAULT 1,
    locked INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS assignments (
      id TEXT PRIMARY KEY, scope TEXT NOT NULL, exam TEXT NOT NULL, fingerprint TEXT NOT NULL,
      teacher TEXT NOT NULL REFERENCES accounts(id), student TEXT NOT NULL REFERENCES accounts(id),
      assigned TEXT NOT NULL, submitted TEXT, answers TEXT, correct INTEGER, total INTEGER,
      UNIQUE (scope,exam,student)
    );
    CREATE INDEX IF NOT EXISTS byStudent ON assignments(student);`)
  const byId = db.prepare('SELECT * FROM accounts WHERE id=?')
  const byName = db.prepare('SELECT * FROM accounts WHERE username=?')
  const insert = db.prepare(
    'INSERT INTO accounts(id,username,name,role,passwordHash) VALUES(?,?,?,?,?)',
  )
  function add(username, name, role) {
    const password = temporary()
    insert.run(randomUUID(), username, name, role, hash(password))
    return password
  }
  const file = join(dir, 'Tai-khoan-ban-dau.txt')
  if (!db.prepare('SELECT 1 FROM accounts LIMIT 1').get()) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const lines = [
        'MATHBANK 0.5  •  MẬT KHẨU TẠM  •  CHỈ DÀNH CHO CHỦ KHO',
        preview
          ? 'Dùng cho bản xem thử Cloud trong cuộc trò chuyện này.'
          : 'Dùng cho bản MathBank trên máy của bạn.',
        'Hãy đăng nhập bằng quanly trước. Mỗi người đặt mật khẩu riêng ở lần đăng nhập đầu.',
        'Chỉ chuyển cho từng người thông tin của chính tài khoản đó. Không gửi cả tệp.',
        'Khi đã đổi hết mật khẩu, hãy xóa tệp này. Không đưa lên GitHub hoặc gửi cho AI.',
        '',
      ]
      for (const [username, name, role] of [
        ['quanly', 'Quản lý', 'admin'],
        ['giaovien', 'Giáo viên', 'teacher'],
        ['hocsinh', 'Học sinh', 'student'],
      ]) {
        lines.push(
          name,
          'Tên đăng nhập: ' + username,
          'Mật khẩu tạm: ' + add(username, name, role),
          '',
        )
      }
      writeFileSync(file, lines.join('\n'), { mode: 0o600, flag: 'wx' })
      db.exec('COMMIT')
      console.log('Mở tệp riêng chứa ba tài khoản ban đầu tại ' + file)
    } catch (e) {
      db.exec('ROLLBACK')
      if (e.code === 'EEXIST')
        throw Error(
          'Đã có tệp mật khẩu cũ ở ' +
            file +
            '. Hãy kiểm tra bản sao dữ liệu và di chuyển tệp cũ sang nơi riêng trước khi tạo kho mới.',
        )
      throw e
    }
  }
  // Các phiên chỉ sống trong tiến trình hiện tại. Bản sao SQLite không chứa mã phiên.
  const sessions = new Map(),
    attempts = new Map()
  const key = (req) => digest(req.headers['x-mathbank-session'] || '')
  function issue(account) {
    const token = randomBytes(32).toString('base64url')
    sessions.set(digest(token), { id: account.id, until: Date.now() + 8 * 60 * 60 * 1000 })
    return { user: safe(account), token }
  }
  function revoke(id) {
    for (const [token, s] of sessions) if (s.id === id) sessions.delete(token)
  }
  function current(req, allowTemporary = false) {
    const s = sessions.get(key(req))
    const user = s && s.until > Date.now() && byId.get(s.id)
    requireAccess(user && !user.locked, 401, 'Hãy đăng nhập lại để tiếp tục.')
    requireAccess(
      allowTemporary || !user.mustChange,
      403,
      'Hãy đổi mật khẩu tạm trước khi sử dụng.',
    )
    return safe(user)
  }
  function verify(account, password, ip, username) {
    const now = Date.now()
    for (const [k, v] of attempts) if (v.until <= now) attempts.delete(k)
    for (const [k, v] of sessions) if (v.until <= now) sessions.delete(k)
    const handle = ip + '/' + username
    const counters = [handle, ip].map(
      (k) => attempts.get(k) || { count: 0, until: now + 5 * 60 * 1000 },
    )
    requireAccess(
      counters[0].count < 8 && counters[1].count < 40,
      429,
      'Có nhiều lần đăng nhập sai. Hãy thử lại sau 5 phút.',
    )
    const ok =
      typeof password === 'string' &&
      password.length <= 128 &&
      matches(password, account?.passwordHash || 'unknown:' + '00'.repeat(64))
    if (!ok || !account || account.locked) {
      ;[handle, ip].forEach((k, i) =>
        attempts.set(k, { ...counters[i], count: counters[i].count + 1 }),
      )
      requireAccess(false, 400, 'Thông tin đăng nhập chưa đúng hoặc tài khoản đang bị khóa.')
    }
    attempts.delete(handle)
  }
  function auth(req, body) {
    const { action, password } = body || {}
    if (action === 'login') {
      const username = normalize(body.username).slice(0, 64)
      const a = byName.get(username)
      verify(a, password, req.socket.remoteAddress, username)
      return issue(a)
    }
    if (action === 'logout') {
      sessions.delete(key(req))
      return { ok: true }
    }
    const user = current(req, true)
    if (req.method === 'GET') return { user }
    check(action === 'password')
    const { newPassword } = body
    verify(byId.get(user.id), password, req.socket.remoteAddress, user.username)
    check(
      typeof newPassword === 'string' &&
        newPassword.trim().length >= 10 &&
        newPassword.length <= 128 &&
        newPassword !== password,
      'Mật khẩu mới cần từ 10 đến 128 ký tự và khác mật khẩu cũ.',
    )
    db.prepare('UPDATE accounts SET passwordHash=?,mustChange=0 WHERE id=?').run(
      hash(newPassword),
      user.id,
    )
    revoke(user.id)
    return issue(byId.get(user.id))
  }
  function accounts(req, body) {
    requireAccess(current(req).role === 'admin')
    let temporaryPassword
    if (req.method === 'POST') {
      const { action, id, name, role } = body
      if (action === 'create') {
        const username = normalize(body.username)
        check(
          /^[a-z0-9_.-]{3,40}$/.test(username),
          'Tên đăng nhập gồm 3–40 chữ cái không dấu, chữ số, dấu chấm, gạch dưới hoặc gạch ngang.',
        )
        check(
          typeof name === 'string' && name.trim().length >= 1 && name.length <= 80,
          'Hãy nhập họ tên.',
        )
        check(
          ['teacher', 'student'].includes(role),
          'Chỉ có thể cấp thêm tài khoản giáo viên hoặc học sinh.',
        )
        check(!byName.get(username), 'Tên đăng nhập đã tồn tại.')
        temporaryPassword = { username, password: add(username, name.trim(), role) }
      } else {
        check(typeof id === 'string')
        const target = byId.get(id)
        requireAccess(target && target.role !== 'admin')
        if (action === 'reset') {
          const password = temporary()
          db.prepare('UPDATE accounts SET passwordHash=?,mustChange=1 WHERE id=?').run(
            hash(password),
            id,
          )
          temporaryPassword = { username: target.username, password }
        } else {
          check(action === 'lock' && typeof body.locked === 'boolean')
          db.prepare('UPDATE accounts SET locked=? WHERE id=?').run(Number(body.locked), id)
        }
        revoke(id)
      }
    }
    return {
      accounts: db.prepare('SELECT * FROM accounts ORDER BY rowid').all().map(safe),
      temporaryPassword,
    }
  }
  return { auth, accounts, current }
}

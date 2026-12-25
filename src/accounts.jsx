import React, { useState, useEffect } from 'react'
import {
  ArrowRight,
  LogOut,
  KeyRound,
  Lock,
  LockOpen,
  Users,
  Contact,
  UserRoundPlus,
  Eye,
  EyeOff,
  ShieldCheck,
  GraduationCap,
  BookOpen,
  ChevronDown,
} from 'lucide-react'
import { request, hasSession, setSession } from './api.js'
import {
  useBank,
  Btn,
  Icon,
  Panel,
  Head,
  Field,
  Modal,
  Select,
  SearchBox,
  Empty,
  norm,
} from './ui.jsx'

export const roles = { admin: 'Quản lý', teacher: 'Giáo viên', student: 'Học sinh' }
const badges = { admin: 'QL', teacher: 'GV', student: 'HS' }
const symbols = { admin: ShieldCheck, teacher: BookOpen, student: GraduationCap }
const labels = {
  admin: 'Quản lý kho câu hỏi và tài khoản',
  teacher: 'Tra cứu kho chung, tạo đề và ma trận',
  student: 'Chọn dạng toán, ôn theo đề và luyện lỗi sai',
}
function ErrorText({ text }) {
  return (
    text && (
      <p className="formerror" role="alert">
        {text}
      </p>
    )
  )
}

function Password({ user, onLogin, logout, close }) {
  const [busy, pending] = useState(false),
    [error, fail] = useState('')
  async function save(e) {
    e.preventDefault()
    const { password, newPassword, repeat } = Object.fromEntries(new FormData(e.target))
    if (newPassword !== repeat) return fail('Hai lần nhập mật khẩu mới chưa trùng nhau.')
    pending(true)
    try {
      const result = await request('/auth', { action: 'password', password, newPassword })
      onLogin(result)
      close?.()
    } catch (err) {
      fail(err.message)
    } finally {
      pending(false)
    }
  }
  return (
    <form className="stack" onSubmit={save}>
      <input autoComplete="username" name="username" readOnly hidden value={user.username} />
      <p>
        {user.name} · @{user.username} · {roles[user.role]}
      </p>
      <Field label={user.mustChange ? 'Mật khẩu tạm' : 'Mật khẩu hiện tại'}>
        <input
          name="password"
          required
          autoComplete="current-password"
          type="password"
          maxLength={128}
        />
      </Field>
      <Field label="Mật khẩu mới">
        <input
          name="newPassword"
          required
          autoComplete="new-password"
          type="password"
          minLength={10}
          maxLength={128}
          placeholder="Ít nhất 10 ký tự"
        />
      </Field>
      <Field label="Nhập lại mật khẩu mới">
        <input name="repeat" required autoComplete="new-password" type="password" maxLength={128} />
      </Field>
      <ErrorText text={error} />
      <Btn type="submit" icon={KeyRound} kind="primary" disabled={busy}>
        Lưu mật khẩu
      </Btn>
      {logout && (
        <Btn icon={LogOut} onClick={logout}>
          Đăng xuất
        </Btn>
      )}
    </form>
  )
}
export function UserButton({ user, onLogin, logout }) {
  const [open, show] = useState(false)
  return (
    <>
      <button
        className="person"
        onClick={() => show(true)}
        aria-label="Tài khoản của tôi"
        title={user.name}
      >
        <b>{badges[user.role]}</b>
        <strong>{roles[user.role]}</strong>
        <ChevronDown size={15} />
      </button>
      {open && (
        <Modal close={() => show(false)} title="Tài khoản của tôi">
          <Password user={user} logout={logout} onLogin={onLogin} close={() => show(false)} />
        </Modal>
      )}
    </>
  )
}
export function Portal({ children }) {
  const [loading, wait] = useState(hasSession),
    [user, setUser] = useState(null),
    [error, fail] = useState(''),
    [busy, pending] = useState(false),
    [visible, reveal] = useState(false)
  useEffect(() => {
    function expired() {
      setUser(null)
      fail('Phiên đã kết thúc. Hãy đăng nhập lại.')
    }
    window.addEventListener('mathbank-expired', expired)
    if (hasSession())
      request('/auth')
        .then((d) => setUser(d.user))
        .catch((e) => fail(e.message))
        .finally(() => wait(false))
    return () => window.removeEventListener('mathbank-expired', expired)
  }, [])
  const onLogin = (result) => {
    setSession(result.token)
    setUser(result.user)
    fail('')
    reveal(false)
  }
  async function login(e) {
    e.preventDefault()
    pending(true)
    try {
      const body = Object.fromEntries(new FormData(e.target))
      onLogin(await request('/auth', { action: 'login', ...body }))
    } catch (err) {
      fail(err.message)
    } finally {
      pending(false)
    }
  }
  async function logout() {
    try {
      await request('/auth', { action: 'logout' })
    } catch {
      fail('Đã thoát trên tab này. Máy chủ chưa xác nhận đăng xuất.')
    }
    setSession(null)
    setUser(null)
    location.hash = ''
  }
  if (loading) return <div className="loading">Đang kiểm tra phiên đăng nhập…</div>
  if (user && !user.mustChange) return children({ user, onLogin, logout })
  return (
    <div className="loginPage">
      <div className="loginWindow">
        <div className="loginIntro">
          <div className="brand">
            <img alt="" width="42" src="/mark.svg" />
            Math<span>Bank</span>
          </div>
          <div className="loginCopy">
            <h1>Ngân hàng đề Toán</h1>
            <p>Từ lớp 6 đến lớp 12</p>
          </div>
          <img className="loginArt" src="/geometry.svg" alt="" />
        </div>
        <div className="loginForm stack">
          {user ? (
            <>
              <h2>Đặt mật khẩu riêng</h2>
              <Password user={user} onLogin={onLogin} logout={logout} />
            </>
          ) : (
            <>
              <div>
                <h2>Đăng nhập</h2>
                <p>Sử dụng tài khoản được cấp để tiếp tục.</p>
              </div>
              <form className="stack" onSubmit={login}>
                <Field label="Tên đăng nhập">
                  <input
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck="false"
                    name="username"
                    required
                    maxLength={40}
                    placeholder="Nhập tên đăng nhập"
                  />
                </Field>
                <Field label="Mật khẩu">
                  <span className="passField">
                    <input
                      autoComplete="current-password"
                      name="password"
                      type={visible ? 'text' : 'password'}
                      maxLength={128}
                      required
                      placeholder="Nhập mật khẩu"
                    />
                    <Icon
                      icon={visible ? EyeOff : Eye}
                      onClick={() => reveal(!visible)}
                      title={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    />
                  </span>
                </Field>
                <ErrorText text={error} />
                <Btn type="submit" kind="primary" disabled={busy}>
                  {busy ? 'Đang đăng nhập…' : 'Đăng nhập'}
                  <ArrowRight size={17} />
                </Btn>
              </form>
              <details>
                <summary>Đăng nhập lần đầu hoặc quên mật khẩu?</summary>
                <p>
                  Giáo viên và học sinh nhận mật khẩu tạm từ người quản lý. Chủ kho mở tệp{' '}
                  <b>Tai-khoan-ban-dau.txt</b> trong thư mục <b>data</b> trên máy chạy MathBank hoặc
                  tải tệp riêng của bản Cloud.
                </p>
              </details>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
export function Accounts() {
  const [people, set] = useState([]),
    [open, show] = useState(false),
    [role, choose] = useState('teacher'),
    [key, issue] = useState(null),
    [error, fail] = useState(''),
    [busy, pending] = useState(false)
  const [filter, select] = useState(''),
    [search, look] = useState('')
  const { toast } = useBank()
  async function update(body) {
    fail('')
    pending(true)
    try {
      const result = await request('/accounts', body)
      set(result.accounts)
      if (result.temporaryPassword) {
        issue(result.temporaryPassword)
        show(false)
        select('')
        look('')
      }
      if (body?.action === 'lock')
        toast(
          body.locked
            ? 'Đã khóa tài khoản và kết thúc các phiên đăng nhập.'
            : 'Đã mở khóa tài khoản.',
        )
    } catch (e) {
      fail(e.message)
    } finally {
      pending(false)
    }
  }
  useEffect(() => {
    update()
  }, [])
  const rows = people.filter(
    (p) =>
      (!filter || p.role === filter) &&
      norm(p.name + ' ' + p.username).includes(norm(search.trim())),
  )
  return (
    <div className="stack">
      <Head title="Quản lý tài khoản" sub="Tài khoản dùng chung cho kho chính và kho thực hành.">
        <Btn
          kind="primary"
          icon={UserRoundPlus}
          onClick={() => {
            show(true)
            fail('')
            choose(filter === 'student' ? 'student' : 'teacher')
          }}
        >
          Thêm tài khoản
        </Btn>
      </Head>
      <div className="roleCards">
        {Object.keys(roles).map((id) => {
          const Symbol = symbols[id]
          return (
            <button
              key={id}
              className={'panel pad stack ' + (filter === id ? 'selected' : '')}
              onClick={() => select(filter === id ? '' : id)}
              aria-pressed={filter === id}
            >
              <div className="row">
                <span className="tile">
                  <Symbol size={21} />
                </span>
                <h2>{roles[id]}</h2>
                <strong className="push">{people.filter((x) => x.role === id).length}</strong>
              </div>
              <p>{labels[id]}</p>
            </button>
          )
        })}
      </div>
      {!open && <ErrorText text={error} />}
      <Panel
        title="Danh sách tài khoản"
        extra={
          <Icon
            icon={Users}
            title="Hiện tất cả"
            onClick={() => {
              select('')
              look('')
            }}
          />
        }
      >
        <div className="pad row">
          <SearchBox value={search} onChange={look} placeholder="Tìm theo tên hoặc tài khoản…" />
          <Select
            aria="Vai trò"
            first="Tất cả vai trò"
            items={Object.entries(roles)}
            value={filter}
            onChange={select}
          />
        </div>
        {!rows.length ? (
          <Empty>{busy ? 'Đang tải…' : 'Không tìm thấy tài khoản phù hợp.'}</Empty>
        ) : (
          rows.map((p) => (
            <div key={p.id} className="row pad divider accountRow">
              <span className="tile">
                <Contact size={20} />
              </span>
              <div className="accountName">
                <h3>{p.name}</h3>
                <p>
                  @{p.username} · {roles[p.role]}
                </p>
              </div>
              <span
                className={'tag ' + (p.locked ? 'blocked' : p.mustChange ? 'draft' : 'approved')}
              >
                <i />
                {p.locked ? 'Đã khóa' : p.mustChange ? 'Chờ đổi mật khẩu' : 'Hoạt động'}
              </span>
              {p.role !== 'admin' && (
                <div className="push row">
                  <Btn
                    icon={KeyRound}
                    disabled={busy}
                    onClick={() => {
                      if (
                        confirm(
                          'Cấp mật khẩu tạm mới và đăng xuất @' +
                            p.username +
                            ' trên mọi thiết bị?',
                        )
                      )
                        update({ action: 'reset', id: p.id })
                    }}
                  >
                    Cấp lại mật khẩu
                  </Btn>
                  <Btn
                    icon={p.locked ? LockOpen : Lock}
                    disabled={busy}
                    onClick={() => {
                      if (
                        p.locked ||
                        confirm('Khóa tài khoản @' + p.username + ' và đăng xuất ngay?')
                      )
                        update({ action: 'lock', id: p.id, locked: !p.locked })
                    }}
                  >
                    {p.locked ? 'Mở khóa' : 'Khóa'}
                  </Btn>
                </div>
              )}
            </div>
          ))
        )}
      </Panel>
      {open && (
        <Modal
          close={() => {
            show(false)
            fail('')
          }}
          title="Thêm tài khoản"
        >
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              update({ action: 'create', role, ...Object.fromEntries(new FormData(e.target)) })
            }}
          >
            <Field label="Vai trò">
              <Select
                aria="Vai trò mới"
                items={[
                  ['teacher', 'Giáo viên'],
                  ['student', 'Học sinh'],
                ]}
                value={role}
                onChange={choose}
              />
            </Field>
            <p>{labels[role]}.</p>
            <Field label="Họ và tên">
              <input name="name" required maxLength={80} />
            </Field>
            <Field label="Tên đăng nhập">
              <input
                name="username"
                required
                minLength={3}
                maxLength={40}
                placeholder="Ví dụ, minh.nguyen"
                autoComplete="off"
              />
            </Field>
            <ErrorText text={error} />
            <Btn icon={UserRoundPlus} type="submit" kind="primary" disabled={busy}>
              Tạo tài khoản
            </Btn>
          </form>
        </Modal>
      )}
      {key && (
        <Modal title="Mật khẩu tạm" close={() => issue(null)}>
          <p>
            Chỉ hiển thị một lần. Gửi riêng cho đúng người dùng. Người nhận phải đổi mật khẩu khi
            đăng nhập.
          </p>
          <Field label="Tên đăng nhập">
            <input readOnly value={key.username} />
          </Field>
          <Field label="Mật khẩu tạm">
            <input readOnly onFocus={(e) => e.target.select()} value={key.password} />
          </Field>
          <Btn kind="primary" onClick={() => issue(null)}>
            Đã lưu thông tin
          </Btn>
        </Modal>
      )}
    </div>
  )
}

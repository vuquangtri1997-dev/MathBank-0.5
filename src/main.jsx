import React, { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Users,
  LogOut,
  LayoutDashboard,
  LibraryBig,
  FolderTree,
  ClipboardCheck,
  FileUp,
  Layers3,
  Files,
  HardDrive,
  BookOpenCheck,
  PanelLeft,
  ChevronRight,
  Plus,
  Upload,
  ArrowRight,
  CheckCircle2,
  Clock3,
  FileText,
  Menu,
  X,
  HelpCircle,
  ChevronDown,
  BookOpen,
  ArrowUpRight,
  Bell,
  Database,
  ShieldCheck,
  RefreshCcw,
  FlaskConical,
  Download,
  AlertCircle,
} from 'lucide-react'
import { Ctx, useBank, Btn, Icon, Panel, Head, Modal, Empty, find, fmt, gradeList } from './ui.jsx'
import { download, pathOf } from './documents.js'
import { Bank, Tree, Question, QuestionTable, ImportPage } from './bank.jsx'
import { Builder, Library, Exam } from './exams.jsx'
import './style.css'
import { bankRequest as request } from './api.js'
import { Portal, UserButton, Accounts } from './accounts.jsx'
import { Student } from './student.jsx'
import { TeacherHome } from './classroom.jsx'
import './accounts.css'
import { SiteLibrary } from './library.jsx'
import './library.css'

const pages = {
  home: ['Tổng quan', LayoutDashboard, Dashboard],
  shared: ['Kho chung', BookOpen, SiteLibrary],
  bank: ['Kho câu hỏi', LibraryBig, Bank],
  tree: ['Cây kiến thức', FolderTree, Tree],
  import: ['Nhập tài liệu', FileUp, ImportPage],
  review: ['Kiểm duyệt', ClipboardCheck, Bank],
  build: ['Tạo đề thi', Layers3, Builder],
  matrix: ['Ma trận đề', BookOpenCheck, Library],
  exams: ['Đề đã tạo', Files, Library],
  accounts: ['Quản lý tài khoản', Users, Accounts],
  data: ['Sao lưu & dữ liệu', Database, Data],
}
const locationParts = () => location.hash.slice(1).split('/')
function App(props) {
  const { user, logout } = props
  const admin = user.role === 'admin'
  const [scope, setScope] = useState(localStorage.getItem('scope') === 'main' ? 'main' : 'demo')
  const [info, setInfo] = useState(null),
    [notice, setNotice] = useState(null),
    [busy, setBusy] = useState(false)
  const [[page, arg], setPage] = useState(locationParts),
    [dialog, modal] = useState(null),
    [side, setSide] = useState(false)
  const timer = useRef()
  const toast = (text, error = false) => {
    clearTimeout(timer.current)
    setNotice({ text, error })
    timer.current = setTimeout(() => setNotice(null), error ? 7500 : 3600)
  }
  function go(route = 'home') {
    location.hash = route
    setSide(false)
    modal(null)
  }
  function changeScope(to) {
    localStorage.setItem('scope', to)
    setScope(to)
    setInfo(null)
    go()
  }
  useEffect(() => {
    function route() {
      setPage(locationParts())
      setSide(false)
      modal(null)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', route)
    return () => window.removeEventListener('hashchange', route)
  }, [])
  useEffect(() => {
    let alive = true
    request(scope)
      .then((v) => {
        if (alive) setInfo(v)
      })
      .catch(() =>
        toast('Không thể kết nối MathBank. Hãy kiểm tra Terminal và tải lại trang.', true),
      )
    return () => {
      alive = false
    }
  }, [scope])
  async function run(action, data, message, expected = info.revision) {
    if (busy) return
    setBusy(true)
    try {
      const next = await request(scope, { revision: expected, action, data })
      if (['classify', 'suggest'].includes(action)) return next.result
      setInfo(next)
      if (message) toast(message)
      return next.state
    } catch (e) {
      if (document.querySelector('dialog[open]')) window.alert(e.message)
      else toast(e.message, true)
    } finally {
      setBusy(false)
    }
  }
  const popup = notice && (
    <button
      role="status"
      onClick={() => setNotice(null)}
      className={'toast ' + (notice.error ? 'bad' : '')}
    >
      <AlertCircle size={18} />
      {notice.text}
      <X size={16} />
    </button>
  )
  if (!info) return <div className="loading">{popup || 'Đang mở MathBank…'}</div>
  const s = info.state
  const current =
    Object.hasOwn(pages, page) &&
    (admin || ['home', 'shared', 'build', 'matrix', 'exams'].includes(page))
      ? page
      : 'home'
  const [label, , Page] = pages[current]
  const View = !admin && current === 'home' ? TeacherHome : Page
  const drafts = s.questions.filter((q) => q.state === 'draft').length
  const ctx = {
    ...info,
    user,
    s,
    page: current,
    arg,
    scope,
    changeScope,
    toast,
    run,
    go,
    modal,
    drafts,
    busy,
  }
  const close = () => modal(null)
  function link(id) {
    const [title, I] = pages[id]
    return (
      <a
        href={'#' + id}
        key={id}
        className={current === id ? 'active' : ''}
        onClick={() => setSide(false)}
      >
        <I size={19} />
        {title}
        {id === 'review' && !!drafts && <b>{drafts}</b>}
      </a>
    )
  }
  return (
    <Ctx.Provider value={ctx}>
      <div className={'layout ' + (side ? 'show' : '')} aria-busy={busy}>
        {side && <div className="shade" onClick={() => setSide(false)} />}
        <aside>
          <div className="brandline">
            <a className="brand" href="#home">
              <img alt="" width="38" src="/mark.svg" />
              Math<span>Bank</span>
            </a>
            <Icon icon={X} title="Đóng menu" onClick={() => setSide(false)} />
          </div>
          <nav>
            {link('home')}
            {link('shared')}
            {admin && (
              <>
                <small>Ngân hàng đề</small>
                {['bank', 'tree', 'import', 'review'].map(link)}
              </>
            )}
            <small>Soạn đề</small>
            {['build', 'matrix', 'exams'].map(link)}
            {admin && (
              <>
                <small>Hệ thống</small>
                {link('accounts')}
                {link('data')}
              </>
            )}
          </nav>
          <div className="sidebottom">
            <button className="space" onClick={() => modal({ kind: 'switch' })}>
              <span className="tile">
                {scope === 'demo' ? <FlaskConical size={19} /> : <HardDrive size={19} />}
              </span>
              <span>
                <strong>{scope === 'demo' ? 'Kho thực hành' : 'Kho chính'}</strong>
                <small>{scope === 'demo' ? 'Dữ liệu mẫu' : 'Dữ liệu riêng'}</small>
              </span>
              <ChevronDown size={16} />
            </button>
          </div>
        </aside>
        <div className="content">
          <header>
            <button className="menu" aria-label="Mở menu" onClick={() => setSide(!side)}>
              <Menu size={22} />
            </button>
            <div className="crumb">
              <PanelLeft size={18} />
              <span>Không gian làm việc</span>
              <ChevronRight size={15} />
              <strong>{label}</strong>
            </div>
            <div className="tools">
              {admin && (
                <>
                  <Icon
                    title="Hướng dẫn"
                    icon={HelpCircle}
                    onClick={() => modal({ kind: 'help' })}
                  />
                  <span className={drafts ? 'dotbell' : ''}>
                    <Icon title="Xem câu chờ duyệt" icon={Bell} onClick={() => go('review')} />
                  </span>
                </>
              )}
              <UserButton {...props} />
              <Icon title="Đăng xuất" icon={LogOut} onClick={logout} />
            </div>
          </header>
          <main>
            <View key={current + arg} />
          </main>
        </div>
      </div>
      {dialog?.kind === 'question' && <Question id={dialog.id} node={dialog.node} close={close} />}
      {dialog?.kind === 'switch' && (
        <Modal close={close} title="Chọn kho dữ liệu">
          <p>Hai kho có dữ liệu riêng. Khi đổi kho, các thay đổi chưa lưu trên biểu mẫu sẽ mất.</p>
          {['demo', 'main'].map((k) => (
            <Btn
              key={k}
              icon={k === 'demo' ? FlaskConical : HardDrive}
              kind={scope === k ? 'primary' : ''}
              onClick={() => (scope === k ? close() : changeScope(k))}
            >
              {k === 'demo' ? 'Kho thực hành · Dữ liệu mẫu' : 'Kho chính · Dữ liệu của bạn'}
            </Btn>
          ))}
        </Modal>
      )}
      {dialog?.kind === 'help' && (
        <Modal close={close} title="Bắt đầu với MathBank">
          <p>
            <b>1. Thử tạo đề.</b> Chọn Tạo đề thi, chọn dạng toán, hình thức, mức độ và số lượng.
            Chỉ câu đã duyệt trong đúng thư mục mới được chọn.
          </p>
          <p>
            <b>2. Mở kho chính.</b> Bấm tên kho ở cuối thanh bên. Kho này có sẵn cây kiến thức và
            chưa có câu hỏi mẫu.
          </p>
          <p>
            <b>3. Thêm câu.</b> Nhập tài liệu hoặc thêm thủ công. Trong Kiểm duyệt, đối chiếu từng
            câu và quyền sử dụng trước khi duyệt.
          </p>
          <p>
            <b>4. Giữ bản sao.</b> Vào Sao lưu & dữ liệu để tải tệp JSON. Bản xem thử và MacBook
            không tự đồng bộ.
          </p>
          <Btn kind="primary" onClick={() => go('build')}>
            Thử tạo đề
          </Btn>
        </Modal>
      )}
      {popup}
    </Ctx.Provider>
  )
}

function Dashboard() {
  const { s, drafts, go, scope } = useBank(),
    q = s.questions.filter((t) => t.state !== 'trash')
  const stats = [
    ['Tổng câu hỏi', q.length, LibraryBig, 'bank'],
    ['Đã kiểm duyệt', q.filter((t) => t.state === 'approved').length, ShieldCheck, 'bank/approved'],
    ['Chờ duyệt', drafts, Clock3, 'review'],
    ['Đề đã tạo', s.exams.length, FileText, 'exams'],
  ]
  const totals = gradeList.map(([id, name]) => ({
    id,
    name,
    total: q.filter((t) => pathOf(s.nodes, t.node)[0].id === id).length,
  }))
  return (
    <div className="stack dashboard">
      <section className="hero">
        <div>
          <h1>Xin chào, Quản lý!</h1>
          <p>Quản lý ngân hàng câu hỏi và tạo đề Toán từ lớp 6 đến lớp 12.</p>
          <div className="row">
            <Btn icon={BookOpen} kind="primary" onClick={() => go('shared')}>
              Kho chung
            </Btn>
            <Btn icon={Upload} onClick={() => go('import')}>
              Nhập tài liệu
            </Btn>
            <Btn icon={Plus} onClick={() => go('build')}>
              Tạo đề thi
            </Btn>
          </div>
        </div>
        <img alt="" src="/geometry.svg" />
      </section>
      <div className="stats">
        {stats.map(([name, num, I, to], i) => (
          <button key={name} onClick={() => go(to)} className={'stat stat' + i}>
            <span className="tile">
              <I size={24} />
            </span>
            <span>
              <small>{name}</small>
              <strong>{fmt(num)}</strong>
            </span>
            <ArrowUpRight size={16} />
          </button>
        ))}
      </div>
      <div className="overview">
        <Panel
          title="Câu hỏi gần đây"
          extra={
            <a href="#bank" className="textlink">
              Xem tất cả <ArrowRight size={15} />
            </a>
          }
        >
          {q.length ? (
            <QuestionTable list={q.slice(0, 5)} compact />
          ) : (
            <Empty>
              Thêm câu hỏi đầu tiên vào kho chính.
              <Btn icon={Plus} onClick={() => go('bank')}>
                Mở kho câu hỏi
              </Btn>
            </Empty>
          )}
        </Panel>
        <Panel title="Câu hỏi theo lớp" cls="dist">
          <div className="bars">
            {totals.map(({ name, id, total }) => (
              <button key={id} onClick={() => go('bank/' + id)}>
                <span>{name}</span>
                <i>
                  <b
                    style={{
                      width: (100 * total) / Math.max(1, ...totals.map((t) => t.total)) + '%',
                    }}
                  />
                </i>
                <strong>{fmt(total)}</strong>
              </button>
            ))}
          </div>
          <div className="distributionfoot">
            Tổng cộng <strong>{fmt(q.length)} câu hỏi</strong>
          </div>
        </Panel>
      </div>
      {scope === 'demo' && (
        <p className="foot">
          Bạn đang ở kho thực hành. <a href="#data">Chuyển sang kho chính</a> khi bắt đầu nhập dữ
          liệu riêng.
        </p>
      )}
    </div>
  )
}
function Data() {
  const { s, scope, changeScope, preview, ai, toast, run } = useBank()
  const backup = () =>
    download(
      new Blob([JSON.stringify(s)], { type: 'application/json' }),
      `MathBank-${scope}-${Date.now()}.json`,
    )
  async function restore(e) {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    try {
      if (f.size > 144 * 1024 * 1024)
        throw Error('Tệp khôi phục quá lớn. Mỗi kho tối đa 128 MiB nội dung.')
      const data = JSON.parse(await f.text())
      if (data.scope !== scope) throw Error('Chọn đúng kho trước khi khôi phục.')
      if (
        confirm(
          'Ghi đè toàn bộ kho đang mở bằng ' +
            f.name +
            '? Trình duyệt sẽ tải bản sao của dữ liệu hiện tại trước. Chỉ dùng tệp do bạn tin cậy.',
        )
      ) {
        backup()
        await run('restore', data, 'Đã khôi phục dữ liệu')
      }
    } catch (err) {
      toast(err.message, true)
    }
  }
  return (
    <div className="stack">
      <Head title="Sao lưu & dữ liệu" sub="Mỗi kho được sao lưu và khôi phục riêng." />
      <Panel title="Kho đang mở">
        <div className="pad stack">
          <h3>
            {scope === 'main' ? 'Kho chính' : 'Kho thực hành'} · {s.questions.length} câu, gồm cả
            thùng rác
          </h3>
          <p>
            {preview
              ? 'Bản xem thử lưu trên máy Cloud. Tải bản sao về MacBook để giữ dữ liệu.'
              : 'Dữ liệu nằm trong tệp data/mathbank.sqlite trên máy chạy máy chủ.'}{' '}
            Hai kho độc lập. Kho chính ban đầu chỉ có cây kiến thức.
          </p>
          <div className="row">
            <Btn icon={RefreshCcw} onClick={() => changeScope(scope === 'main' ? 'demo' : 'main')}>
              Chuyển sang kho {scope === 'main' ? 'thực hành' : 'chính'}
            </Btn>
          </div>
        </div>
      </Panel>
      <Panel title="Sao lưu thủ công">
        <div className="pad stack">
          <p>
            Tệp JSON chứa câu hỏi, đáp án, ma trận, đề và trạng thái kiểm duyệt của kho này. Lưu ở
            nơi riêng tư. Khôi phục sẽ thay câu hỏi và quyền chia sẻ của kho đang mở, có thể làm ẩn
            bài tự luyện. Chỉ bản sao SQLite đầy đủ giữ tài khoản, bài làm, tài liệu và tệp đính
            kèm.
          </p>
          <div className="row">
            <Btn icon={Download} kind="primary" onClick={backup}>
              Tải bản sao JSON
            </Btn>
            <label className="btn">
              <Upload size={17} />
              Khôi phục từ JSON
              <input hidden type="file" accept=".json" onChange={restore} />
            </label>
          </div>
        </div>
      </Panel>
      <Panel title="Thông tin phiên bản">
        <div className="pad stack">
          <p>
            MathBank 0.5 · Quản lý, giáo viên và học sinh · SQLite · Tối đa 128 MiB câu hỏi mỗi kho
            · Tệp chia sẻ đến 2 GiB · AI {ai ? 'đã cấu hình' : 'chưa bật'}. Chỉ dùng trên máy cá
            nhân hoặc trong bản xem thử riêng. Chưa hỗ trợ thanh toán.
          </p>
        </div>
      </Panel>
    </div>
  )
}
createRoot(document.getElementById('root')).render(
  <Portal>
    {(props) => (props.user.role === 'student' ? <Student {...props} /> : <App {...props} />)}
  </Portal>,
)

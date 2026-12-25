import React, { useEffect, useState, useRef, useMemo } from 'react'
import {
  Plus,
  BookOpen,
  Download,
  Files,
  FileText,
  Pencil,
  RefreshCcw,
  ListChecks,
  ArrowRight,
  Target,
  Check,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import {
  Btn,
  Icon,
  Field,
  Grade,
  Level,
  Type,
  Select,
  SearchBox,
  Tick,
  Head,
  Panel,
  Modal,
  Empty,
  Rich,
  levels,
  types,
  gradeList,
  norm,
  useBank,
} from './ui.jsx'
import { audiences, chunkSize, fileLimit, fileTypes } from './sharing.js'
import { request } from './api.js'
import { QuestionBody } from './bank.jsx'
import { download, pathOf } from './documents.js'
import { stamp } from './classroom.jsx'

const scopeName = (scope) => (scope === 'main' ? 'Kho chính' : 'Kho thực hành')
const grades = Object.fromEntries(gradeList)
const accessOptions = Object.entries(audiences)
const sizeLabel = (n) =>
  n >= 1024 ** 2
    ? (n / 1024 ** 2).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' MiB'
    : Math.ceil(n / 1024) + ' KiB'
const encode = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result.split(',')[1])
    reader.onerror = () => reject(Error('Không đọc được tệp. Vui lòng thử lại.'))
    reader.readAsDataURL(blob)
  })
function Editor({ doc, url, close, reload }) {
  const [title, name] = useState(doc.title || ''),
    [note, write] = useState(doc.note || ''),
    [grade, choose] = useState(doc.grade || '')
  const [audience, share] = useState(doc.audience || 'private'),
    [rights, confirmRights] = useState(false)
  const [file, attach] = useState(null),
    [detach, remove] = useState(false)
  const [busy, progress] = useState(''),
    [error, fail] = useState('')
  const cancel = useRef(false)
  async function save() {
    let token = null
    try {
      fail('')
      if (!title.trim() || !(note.trim() || file || (!detach && doc.filename)))
        throw Error('Điền tên và nhập nội dung hoặc đính kèm một tệp.')
      if (audience !== 'private' && !rights) throw Error('Vui lòng xác nhận quyền chia sẻ.')
      progress('Đang lưu…')
      if (file) {
        if (!file.size || file.size > fileLimit) throw Error('Tệp trống hoặc lớn hơn 2 GiB.')
        cancel.current = false
        token = (await request(url, { action: 'begin', filename: file.name, size: file.size }))
          .token
        for (let position = 0; position < file.size; position += chunkSize) {
          if (cancel.current) throw Error('Đã hủy tải tệp.')
          progress('Đang tải ' + Math.floor((position / file.size) * 100) + '%')
          const content = await encode(file.slice(position, position + chunkSize))
          await request(url, { action: 'chunk', token, position, content })
        }
        if (cancel.current) throw Error('Đã hủy tải tệp.')
      }
      progress('Đang lưu…')
      await request(url, {
        action: 'save',
        id: doc.id,
        version: doc.version,
        title,
        note,
        grade,
        audience,
        rights,
        token,
        detach,
      })
      reload()
      close()
    } catch (e) {
      if (token) await request(url, { action: 'cancel', token }).catch(() => {})
      fail(e.message)
    } finally {
      progress('')
    }
  }
  return (
    <Modal
      title={doc.id ? 'Cập nhật tài liệu' : 'Thêm tài liệu'}
      close={() => {
        if (!busy) close()
      }}
    >
      <fieldset disabled={!!busy} className="docFields stack">
        <Field label="Tên tài liệu">
          <input
            maxLength={180}
            placeholder="Ví dụ, Đề cương học kì I"
            value={title}
            onChange={(e) => name(e.target.value)}
          />
        </Field>
        <div className="shelfPair">
          <Field label="Khối lớp">
            <Select first="Tất cả lớp" items={gradeList} value={grade} onChange={choose} />
          </Field>
          <Field label="Quyền xem">
            <Select items={accessOptions} value={audience} onChange={share} />
          </Field>
        </div>
        <Field label="Nội dung hoặc mô tả">
          <textarea
            rows={4}
            maxLength={20000}
            placeholder="Nhập hướng dẫn, công thức hoặc mô tả tệp…"
            value={note}
            onChange={(e) => write(e.target.value)}
          />
        </Field>
        {doc.filename && !file && (
          <Tick value={detach} onChange={remove}>
            Gỡ tệp hiện tại ({doc.filename})
          </Tick>
        )}
        <Field label={doc.filename ? 'Thay tệp đính kèm' : 'Tệp đính kèm (tùy chọn)'}>
          <input
            type="file"
            accept={fileTypes.map((t) => '.' + t).join(',')}
            onChange={(e) => {
              const f = e.target.files[0]
              attach(f)
              if (f && !title.trim()) name(f.name.replace(/\.[^.]+$/, '').slice(0, 180))
            }}
          />
        </Field>
        <small>
          Word, PDF, JPG, PNG hoặc WebP · Tối đa 2 GiB mỗi tệp. Người có quyền xem có thể tải bản
          gốc, gồm cả đáp án nếu có.
        </small>
        {audience !== 'private' && (
          <Tick value={rights} onChange={confirmRights}>
            Tôi đã kiểm tra nội dung và có quyền chia sẻ tài liệu này.
          </Tick>
        )}
      </fieldset>
      {error && (
        <p role="alert" className="formerror">
          {error}
        </p>
      )}
      <div className="row end">
        {!busy ? (
          <Btn onClick={close}>Hủy</Btn>
        ) : (
          busy.includes('%') && (
            <Btn
              onClick={() => {
                cancel.current = true
              }}
            >
              Hủy tải
            </Btn>
          )
        )}
        <Btn icon={Check} kind="primary" disabled={!!busy} onClick={save}>
          {busy || 'Lưu tài liệu'}
        </Btn>
      </div>
    </Modal>
  )
}
function Doc({ doc, url, admin, edit }) {
  const [busy, wait] = useState(false),
    [error, fail] = useState('')
  async function get() {
    wait(true)
    fail('')
    try {
      const dest =
        doc.size >= 64 * 1024 ** 2 && window.showSaveFilePicker
          ? await window.showSaveFilePicker({ suggestedName: doc.filename })
          : null
      const response = await request(
        url + '&file=' + doc.id + '&version=' + doc.version,
        null,
        true,
      )
      if (dest) await response.body.pipeTo(await dest.createWritable())
      else download(await response.blob(), doc.filename)
    } catch (e) {
      if (e.name !== 'AbortError') fail(e.message)
    } finally {
      wait(false)
    }
  }
  return (
    <article className="shelfItem pad divider">
      <span className="tile">
        <FileText size={21} />
      </span>
      <div className="shelfCopy">
        <div className="row">
          <small>
            {grades[doc.grade] || 'Tất cả lớp'} · {stamp(doc.updated)}
          </small>
          {admin && <Badge value={doc.audience} />}
        </div>
        <h3>{doc.title}</h3>
        {doc.note && (
          <div className="shelfNote">
            <Rich text={doc.note} />
          </div>
        )}
        {doc.filename && (
          <small>
            {doc.filename} · {sizeLabel(doc.size)}
          </small>
        )}
        {error && (
          <p role="alert" className="formerror">
            {error}
          </p>
        )}
      </div>
      <div className="row">
        {doc.filename && (
          <Btn icon={Download} onClick={get} disabled={busy}>
            {busy ? 'Đang tải…' : 'Tải tệp'}
          </Btn>
        )}
        {admin && (
          <Btn icon={Pencil} onClick={() => edit(doc)}>
            Chỉnh sửa
          </Btn>
        )}
      </div>
    </article>
  )
}
function Badge({ value }) {
  return <span className={'shelfBadge ' + value}>{audiences[value]}</span>
}
const pageSize = 10
function Pager({ page, show, total }) {
  if (total <= pageSize) return null
  const n = Math.ceil(total / pageSize)
  return (
    <div className="row end pad divider">
      <Icon
        icon={ChevronLeft}
        title="Trang trước"
        disabled={page === 0}
        onClick={() => show(page - 1)}
      />
      <span>
        Trang {page + 1} / {n}
      </span>
      <Icon
        icon={ChevronRight}
        title="Trang sau"
        disabled={page + 1 >= n}
        onClick={() => show(page + 1)}
      />
    </div>
  )
}
function ResourceList({ data, tab, scope, url, reload, admin, start, edit, run, busy }) {
  const docs = tab === 'docs'
  const [grade, choose] = useState(''),
    [text, search] = useState(''),
    [filter, access] = useState(''),
    [topic, setTopic] = useState('')
  const [level, setLevel] = useState(''),
    [type, setType] = useState(''),
    [page, show] = useState(0)
  const [ids, select] = useState([]),
    [audience, share] = useState('both')
  const [loading, wait] = useState(false),
    [error, fail] = useState('')
  const paths = useMemo(
    () =>
      new Map(
        [...new Set(data.questions.map((q) => q.node))].map((id) => {
          const nodes = pathOf(data.nodes, id)
          return [id, { label: nodes.map((n) => n.name).join(' › '), grade: nodes[0]?.id }]
        }),
      ),
    [data],
  )
  const options = [...paths]
    .filter(([, t]) => !grade || grade === t.grade)
    .map(([id, t]) => [id, t.label])
    .sort((a, b) => a[1].localeCompare(b[1], 'vi', { numeric: true }))
  const term = norm(text.trim())
  const rows = (docs ? data.documents : data.questions).filter((r) => {
    if (filter && r.audience !== filter) return false
    if (docs)
      return (
        (!grade || !r.grade || r.grade === grade) &&
        (!term || norm([r.title, r.note, r.filename].join(' ')).includes(term))
      )
    const path = paths.get(r.node)
    return (
      (!grade || path.grade === grade) &&
      (!topic || r.node === topic) &&
      (level === '' || r.level === level) &&
      (!type || r.type === type) &&
      (!term || norm([r.id, r.text, path.label].join(' ')).includes(term))
    )
  })
  const slice = rows.slice(page * pageSize, (page + 1) * pageSize)
  const reset = (fn) => (value) => {
    show(0)
    select([])
    fn(value)
  }
  async function update() {
    if (
      ids.length > 1 &&
      !confirm('Đổi quyền xem của ' + ids.length + ' câu thành “' + audiences[audience] + '”?')
    )
      return
    const next = await run(
      'share',
      { ids, audience },
      'Đã cập nhật quyền xem cho ' + ids.length + ' câu.',
      data.revision,
    )
    if (next) reload()
  }
  async function practice(q) {
    wait(true)
    fail('')
    try {
      const { id } = await request('/practice?scope=' + scope, {
        action: 'one',
        data: { id: q.id },
      })
      await start(id)
    } catch (e) {
      fail(e.message)
    } finally {
      wait(false)
    }
  }
  return (
    <Panel>
      <div className="pad stack shelfFilter">
        <div className="row">
          <SearchBox
            value={text}
            onChange={reset(search)}
            placeholder={docs ? 'Tìm theo tên, nội dung, tên tệp…' : 'Tìm câu hỏi hoặc dạng toán…'}
          />
          <Grade
            value={grade}
            all
            onChange={reset((v) => {
              choose(v)
              setTopic('')
            })}
          />
          {admin && (
            <Select
              aria="Lọc quyền xem"
              value={filter}
              first="Mọi quyền xem"
              items={accessOptions}
              onChange={reset(access)}
            />
          )}
        </div>
        {!docs && (
          <div className="row">
            <Select
              aria="Lọc dạng toán"
              value={topic}
              first="Tất cả dạng toán"
              items={options}
              onChange={reset(setTopic)}
            />
            <Level value={level} all onChange={reset(setLevel)} />
            <Type value={type} all onChange={reset(setType)} />
          </div>
        )}
        {admin && !docs && rows.length > 0 && (
          <div className="row accessBar">
            <Tick
              value={ids.length === rows.length}
              onChange={(on) => select(on ? rows.map((q) => q.id) : [])}
            >
              Chọn tất cả {rows.length} câu
            </Tick>
            <div className="push row">
              <Select
                aria="Cấp quyền xem"
                items={accessOptions}
                value={audience}
                onChange={share}
              />
              <Btn kind="primary" disabled={busy || !ids.length} onClick={update}>
                Áp dụng ({ids.length})
              </Btn>
            </div>
          </div>
        )}
        {error && (
          <p role="alert" className="formerror">
            {error}
          </p>
        )}
      </div>
      {!rows.length && (
        <Empty>
          {term || grade || topic || filter || type || level !== ''
            ? 'Không có kết quả. Hãy thử đổi bộ lọc.'
            : docs
              ? admin
                ? 'Chọn “Thêm tài liệu” để đăng tệp hoặc viết nội dung đầu tiên.'
                : 'Chưa có tài liệu được chia sẻ trong kho này.'
              : admin
                ? 'Hãy duyệt câu hỏi trước khi chia sẻ.'
                : 'Chưa có câu hỏi được chia sẻ trong kho này.'}
        </Empty>
      )}
      {slice.map((q) =>
        docs ? (
          <Doc doc={q} key={q.id} {...{ admin, url, edit }} />
        ) : (
          <article key={q.id} className="shelfItem pad divider">
            {admin && (
              <input
                type="checkbox"
                aria-label={'Chọn ' + q.id}
                checked={ids.includes(q.id)}
                onChange={(e) =>
                  select(e.target.checked ? [...ids, q.id] : ids.filter((id) => id !== q.id))
                }
              />
            )}
            <div className="shelfCopy">
              <small>{paths.get(q.node).label}</small>
              <div className="row">
                <b>
                  {types[q.type]} · {levels[q.level]}
                </b>
                {admin && <Badge value={q.audience} />}
              </div>
              <div className="shelfNote">
                <QuestionBody q={q} />
              </div>
              {!start && (
                <details>
                  <summary>Đáp án và lời giải</summary>
                  <Rich text={q.answer} />
                  {q.solution && (
                    <p>
                      <Rich text={q.solution} />
                    </p>
                  )}
                </details>
              )}
            </div>
            {start && (
              <Btn icon={Target} disabled={loading} onClick={() => practice(q)}>
                Làm câu này
              </Btn>
            )}
          </article>
        ),
      )}
      <Pager
        page={page}
        show={(v) => {
          show(v)
          window.scrollTo(0, 0)
        }}
        total={rows.length}
      />
    </Panel>
  )
}

function useResources(url) {
  const [version, again] = useState(0),
    [data, store] = useState(null),
    [error, fail] = useState('')
  useEffect(() => {
    let live = true
    store(null)
    fail('')
    request(url)
      .then((next) => {
        if (live) store(next)
      })
      .catch((e) => {
        if (live) fail(e.message)
      })
    return () => {
      live = false
    }
  }, [url, version])
  return { data, error, reload: () => again((v) => v + 1) }
}
function SwitchScope({ scope, change }) {
  return (
    <Select
      aria="Kho dữ liệu"
      value={scope}
      items={['demo', 'main'].map((k) => [k, scopeName(k)])}
      onChange={change}
    />
  )
}
export function SiteLibrary() {
  const { scope, user, run, busy } = useBank()
  return <Shared key={scope} {...{ scope, user, run, busy }} />
}
export function StudentLibrary({ start, exercise = false }) {
  const [scope, choose] = useState(
    localStorage.getItem('student-scope') === 'main' ? 'main' : 'demo',
  )
  const change = (value) => {
    localStorage.setItem('student-scope', value)
    choose(value)
  }
  return exercise ? (
    <ByTopic key={scope} {...{ scope, change, start }} />
  ) : (
    <Shared key={scope} {...{ scope, change, start }} />
  )
}
function Shared({ scope, change, user, run, busy, start }) {
  const admin = user?.role === 'admin',
    url = '/library?scope=' + scope
  const { data, error, reload } = useResources(url)
  const [tab, open] = useState('docs'),
    [doc, edit] = useState(null)
  return (
    <div className="stack shelf">
      <Head
        title="Kho chung"
        sub={
          scopeName(scope) +
          ' · ' +
          (admin
            ? 'Quản lý tài liệu và quyền xem các câu đã duyệt.'
            : 'Tài liệu và bài tập được quản lý chia sẻ.')
        }
      >
        {change && <SwitchScope {...{ scope, change }} />}
        <Icon icon={RefreshCcw} title="Tải lại kho" onClick={reload} />
        {admin && tab === 'docs' && (
          <Btn kind="primary" icon={Plus} onClick={() => edit({})}>
            Thêm tài liệu
          </Btn>
        )}
      </Head>
      {doc && <Editor {...{ doc, url, reload }} close={() => edit(null)} />}
      {error ? (
        <p role="alert" className="formerror">
          {error}
        </p>
      ) : !data ? (
        <p>Đang tải kho…</p>
      ) : (
        <>
          <div className="row">
            <div className="tabs">
              <button className={tab === 'docs' ? 'on' : ''} onClick={() => open('docs')}>
                <Files size={16} />
                Tài liệu ({data.documents.length})
              </button>
              <button className={tab === 'bank' ? 'on' : ''} onClick={() => open('bank')}>
                <ListChecks size={16} />
                Bài tập ({data.questions.length})
              </button>
            </div>
            {admin && tab === 'bank' && (
              <a className="textlink push" href="#review">
                Kiểm duyệt câu hỏi <ArrowRight size={15} />
              </a>
            )}
          </div>
          <ResourceList
            key={tab}
            {...{ tab, data, url, admin, start, run, busy, edit, scope, reload }}
          />
        </>
      )}
    </div>
  )
}
function ByTopic({ scope, change, start }) {
  const url = '/practice?scope=' + scope
  const { data, error, reload } = useResources(url)
  const [grade, choose] = useState(''),
    [text, search] = useState(''),
    [level, setLevel] = useState(''),
    [type, setType] = useState('')
  const [picked, pick] = useState(null),
    [count, number] = useState(1),
    [pending, wait] = useState(false),
    [message, fail] = useState('')
  const rows = useMemo(
    () =>
      data?.counts
        .map((c) => {
          const path = pathOf(data.nodes, c.node)
          return { ...c, path: path.map((n) => n.name), grade: path[0].id }
        })
        .sort(
          (a, b) =>
            a.path.join(' ').localeCompare(b.path.join(' '), 'vi', { numeric: true }) ||
            a.level - b.level,
        ) || [],
    [data],
  )
  const show = rows.filter(
    (r) =>
      (!grade || r.grade === grade) &&
      (level === '' || level === r.level) &&
      (!type || type === r.type) &&
      norm(r.path.join(' ')).includes(norm(text.trim())),
  )
  async function begin() {
    wait(true)
    fail('')
    try {
      const { node, type, level } = picked
      const { id } = await request(url, {
        action: 'topic',
        data: { node, type, level, count: Number(count) },
      })
      pick(null)
      await start(id)
    } catch (e) {
      fail(e.message)
    } finally {
      wait(false)
    }
  }
  return (
    <div className="stack shelf">
      <Head title="Luyện theo dạng" sub="Chọn lớp và dạng toán, sau đó đặt số câu bạn muốn luyện.">
        <SwitchScope {...{ scope, change }} />
        <Icon icon={RefreshCcw} title="Tải lại kho" onClick={reload} />
      </Head>
      {error ? (
        <p role="alert" className="formerror">
          {error}
        </p>
      ) : !data ? (
        <p>Đang tải dạng toán…</p>
      ) : (
        <>
          <Panel>
            <div className="pad stack shelfFilter">
              <div className="gradeChips">
                {[['', 'Tất cả lớp'], ...gradeList].map(([v, label]) => (
                  <button key={v} aria-pressed={grade === v} onClick={() => choose(v)}>
                    {label}
                  </button>
                ))}
              </div>
              <div className="row">
                <SearchBox
                  value={text}
                  onChange={search}
                  placeholder="Tìm dạng toán, ví dụ phương trình…"
                />
                <Level value={level} all onChange={setLevel} />
                <Type value={type} all onChange={setType} />
              </div>
            </div>
          </Panel>
          {show.length ? (
            <div className="topicCards">
              {show.map((r) => (
                <button
                  className="panel topicCard"
                  key={JSON.stringify([r.node, r.type, r.level])}
                  onClick={() => {
                    pick(r)
                    number(Math.min(5, r.count))
                    fail('')
                  }}
                >
                  <span className="row">
                    <span className="shelfBadge">{r.path[0]}</span>
                    <small>{types[r.type]}</small>
                    <small className="push">{levels[r.level]}</small>
                  </span>
                  <span className="topicTitle">{r.path.at(-1)}</span>
                  <small>{r.path.slice(1, -1).join(' › ') || r.path[0]}</small>
                  <span className="cardAction row">
                    <BookOpen size={16} />
                    {r.count} câu có sẵn<span className="push">Chọn dạng</span>
                    <ArrowRight size={16} />
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <Panel>
              <Empty>
                {rows.length
                  ? 'Chưa có dạng phù hợp. Hãy đổi lớp hoặc bộ lọc.'
                  : 'Kho này chưa có câu được chia sẻ. Bạn có thể đổi kho phía trên.'}
              </Empty>
            </Panel>
          )}
          {picked && (
            <Modal
              title="Tạo bài tự luyện"
              close={() => {
                if (!pending) pick(null)
              }}
            >
              <div>
                <p>{picked.path.slice(0, -1).join(' › ')}</p>
                <h2>{picked.path.at(-1)}</h2>
              </div>
              <div className="row">
                <span className="shelfBadge">{types[picked.type]}</span>
                <span>{levels[picked.level]}</span>
              </div>
              <Field label={'Số câu muốn luyện (1–' + Math.min(100, picked.count) + ')'}>
                <input
                  type="number"
                  min="1"
                  max={Math.min(100, picked.count)}
                  value={count}
                  onChange={(e) => number(e.target.value)}
                />
              </Field>
              <p>
                Các câu được chọn ngẫu nhiên, không trùng trong cùng một lượt. Nộp bài để xem đáp án
                và lời giải.
              </p>
              {message && (
                <p className="formerror" role="alert">
                  {message}
                </p>
              )}
              <Btn
                kind="primary"
                icon={Target}
                onClick={begin}
                disabled={
                  pending ||
                  !Number.isInteger(Number(count)) ||
                  Number(count) < 1 ||
                  Number(count) > Math.min(100, picked.count)
                }
              >
                {pending ? 'Đang tạo bài…' : 'Bắt đầu luyện'}
              </Btn>
            </Modal>
          )}
        </>
      )}
    </div>
  )
}

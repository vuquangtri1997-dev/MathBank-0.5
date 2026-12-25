import { audiences } from './sharing.js'
import React, { useState, useEffect, useRef } from 'react'
import {
  FileText,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  Plus,
  Upload,
  Trash2,
  Pencil,
  Check,
  CheckCircle2,
  FolderPlus,
  Save,
  ArrowRight,
  RotateCcw,
  Pause,
  ArrowLeft,
  BookOpen,
  FileUp,
  Sparkles,
} from 'lucide-react'
import {
  useBank,
  Btn,
  Icon,
  Panel,
  Head,
  Tag,
  Rich,
  Field,
  Select,
  Topic,
  Type,
  Level,
  Grade,
  Empty,
  SearchBox,
  Modal,
  Tick,
  FormButtons,
  levels,
  types,
  states,
  find,
  norm,
} from './ui.jsx'
import { pathOf, parseQuestions, makeSuggest } from './documents.js'
import { readFile } from './reader.js'
import { MAX_QUESTIONS } from './parts.js'

export function QuestionTable({ list, compact = false }) {
  const { s, modal } = useBank()
  return (
    <div className="scroll">
      <table className={compact ? 'compact' : ''}>
        <thead>
          <tr>
            <th>Nội dung câu hỏi</th>
            <th>Lớp</th>
            {!compact && (
              <>
                <th>Hình thức</th>
                <th>Mức độ</th>
              </>
            )}
            <th>Trạng thái</th>
          </tr>
        </thead>
        <tbody>
          {list.map((q) => {
            const path = pathOf(s.nodes, q.node)
            const show = () => modal({ kind: 'question', id: q.id })
            return (
              <tr key={q.id} onClick={show}>
                <td>
                  <button type="button" className="qname">
                    <span>
                      <Rich text={q.text} />
                    </span>
                    <small>
                      {!compact ? q.id + ' · ' : ''}
                      {path.at(-1).name}
                    </small>
                  </button>
                </td>
                <td>
                  <span className="grade">{path[0].name}</span>
                </td>
                {!compact && (
                  <>
                    <td>{types[q.type]}</td>
                    <td>{levels[q.level]}</td>
                  </>
                )}
                <td>
                  <Tag state={q.state} />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export function Bank() {
  const { page, arg, modal, s, go } = useBank()
  const review = page === 'review'
  const [search, setSearch] = useState(''),
    [type, setType] = useState(''),
    [level, setLevel] = useState('')
  const [state, setState] = useState(review ? 'draft' : arg === 'approved' ? 'approved' : '')
  const [node, setNode] = useState(find(s.nodes, arg)?.id || '')
  const [offset, setOffset] = useState(0)
  const filter = (fn) => (v) => {
    fn(v)
    setOffset(0)
  }
  const list = s.questions.filter(
    (q) =>
      (state ? q.state === state : q.state !== 'trash') &&
      (!type || q.type === type) &&
      (level === '' || q.level === level) &&
      (!node || pathOf(s.nodes, q.node).some((n) => n.id === node)) &&
      (!search || norm(q.text + ' ' + q.source + ' ' + q.id).includes(norm(search))),
  )
  const start = Math.max(0, Math.min(offset, Math.floor((list.length - 1) / 12) * 12))
  return (
    <div className="stack">
      <Head
        title={review ? 'Kiểm duyệt câu hỏi' : 'Kho câu hỏi'}
        sub={
          review
            ? 'Mở từng câu để kiểm tra nội dung, đáp án và quyền sử dụng.'
            : 'Tìm kiếm và quản lý câu hỏi theo dạng toán.'
        }
      >
        <Btn icon={Upload} onClick={() => go('import')}>
          Nhập tài liệu
        </Btn>
        <Btn icon={Plus} kind="primary" onClick={() => modal({ kind: 'question', node })}>
          Thêm câu hỏi
        </Btn>
      </Head>
      <Panel>
        <div className="pad stack filters">
          <div className="twocol">
            <SearchBox value={search} onChange={filter(setSearch)} />
            <Topic all value={node} onChange={filter(setNode)} />
          </div>
          <div className="row">
            <Type all value={type} onChange={filter(setType)} />
            <Level all value={level} onChange={filter(setLevel)} />
            {!review && (
              <Select
                aria="Trạng thái"
                value={state}
                onChange={filter(setState)}
                items={Object.entries(states)}
                first="Mọi trạng thái"
              />
            )}
            <strong className="count">{list.length} câu hỏi</strong>
          </div>
        </div>
        {list.length ? (
          <QuestionTable list={list.slice(start, start + 12)} />
        ) : (
          <Empty>Không có câu hỏi phù hợp.</Empty>
        )}
        {list.length > 12 && (
          <div className="pager row">
            <Icon
              icon={ArrowLeft}
              title="Trang trước"
              disabled={!start}
              onClick={() => setOffset(start - 12)}
            />
            {start + 1}–{Math.min(start + 12, list.length)} / {list.length}
            <Icon
              icon={ArrowRight}
              title="Trang tiếp"
              disabled={start + 12 >= list.length}
              onClick={() => setOffset(start + 12)}
            />
          </div>
        )}
      </Panel>
    </div>
  )
}

export function QFields({ q, patch, grade }) {
  return (
    <div className="stack">
      <Field label="Thư mục kiến thức">
        <Topic value={q.node} grade={grade} onChange={(node) => patch({ node })} />
      </Field>
      <div className="twocol">
        <Field label="Hình thức">
          <Type
            value={q.type}
            onChange={(type) =>
              patch({ type, options: type === 'mc' ? ['', '', '', ''] : [], answer: '' })
            }
          />
        </Field>
        <Field label="Mức độ">
          <Level value={q.level} onChange={(level) => patch({ level })} />
        </Field>
      </div>
    </div>
  )
}
export function Question({ id, node, close }) {
  const { s, run } = useBank(),
    old = find(s.questions, id)
  const [edit, setEdit] = useState(!old)
  const [q, setQ] = useState(
    old || {
      text: '',
      options: [],
      type: 'essay',
      source: '',
      answer: '',
      solution: '',
      level: 1,
      node: node || 'g9',
    },
  )
  const [audience, share] = useState('private')
  const [rights, setRights] = useState(false),
    [reviewed, setReviewed] = useState(false)
  const patch = (p) => setQ({ ...q, ...p })
  const status = async (state) => {
    if (
      state !== 'approved' &&
      old.state === 'approved' &&
      !confirm('Các đề đã dùng câu này sẽ bị ngừng sử dụng. Tiếp tục?')
    )
      return
    if (await run('status', { id, state, rights, reviewed, audience }, 'Đã cập nhật trạng thái'))
      close()
  }
  const save = async (e) => {
    e.preventDefault()
    if (
      old?.state === 'approved' &&
      !confirm('Lưu sẽ đưa câu này về chờ duyệt và ngừng các đề đã sử dụng câu này. Tiếp tục?')
    )
      return
    if (await run('save', q, 'Đã lưu vào danh sách chờ duyệt')) close()
  }
  return (
    <Modal
      close={close}
      title={edit ? (old ? 'Chỉnh sửa câu hỏi' : 'Thêm câu hỏi') : 'Chi tiết câu hỏi · ' + old.id}
      wide
    >
      {edit ? (
        <form className="stack" onSubmit={save}>
          <QFields q={q} patch={patch} />
          <Field label="Nội dung câu hỏi · Viết công thức giữa hai dấu $, ví dụ $x^2$">
            <textarea
              required
              rows="3"
              value={q.text}
              onChange={(e) => patch({ text: e.target.value })}
            />
          </Field>
          {q.text && (
            <div className="mathbox">
              <Rich text={q.text} />
            </div>
          )}
          {q.type === 'mc' && (
            <div className="twocol">
              {q.options.map((o, i) => (
                <Field label={'Phương án ' + 'ABCD'[i]} key={i}>
                  <input
                    value={o}
                    onChange={(e) =>
                      patch({ options: q.options.map((v, j) => (i === j ? e.target.value : v)) })
                    }
                  />
                </Field>
              ))}
            </div>
          )}
          <div className="twocol">
            <Field label="Đáp án">
              {q.type === 'mc' ? (
                <Select
                  value={q.answer}
                  first="Chọn đáp án"
                  items={[...'ABCD'].map((v) => [v, v])}
                  onChange={(answer) => patch({ answer })}
                />
              ) : (
                <input value={q.answer} onChange={(e) => patch({ answer: e.target.value })} />
              )}
            </Field>
            <Field label="Nguồn tài liệu">
              <input value={q.source} onChange={(e) => patch({ source: e.target.value })} />
            </Field>
          </div>
          <Field label="Lời giải">
            <textarea
              rows="3"
              value={q.solution}
              onChange={(e) => patch({ solution: e.target.value })}
            />
          </Field>
          <FormButtons close={close} label="Lưu chờ duyệt" />
        </form>
      ) : (
        <>
          <div className="row">
            <Tag state={old.state} />
            <span>
              {types[q.type]} · {levels[q.level]}
            </span>
          </div>
          <p>
            {pathOf(s.nodes, q.node)
              .map((n) => n.name)
              .join(' › ')}
          </p>
          <div className="mathbox">
            <QuestionBody q={old} />
          </div>
          <div>
            <b>Đáp án</b>　<Rich text={old.answer || 'Chưa có'} />
          </div>
          <div>
            <b>Lời giải</b>
            <div>
              <Rich text={old.solution || 'Chưa có'} />
            </div>
          </div>
          <p>Nguồn · {old.source || 'Chưa ghi'}</p>
          {old.state === 'draft' && (
            <div className="notice stack">
              <Field label="Quyền xem sau khi duyệt">
                <Select value={audience} items={Object.entries(audiences)} onChange={share} />
              </Field>
              <Tick value={reviewed} onChange={setReviewed}>
                Tôi đã kiểm tra đề, phân loại, đáp án và các công thức.
              </Tick>
              <Tick value={rights} onChange={setRights}>
                Tôi xác nhận có quyền sử dụng thương mại câu hỏi này.
              </Tick>
            </div>
          )}
          <div className="row">
            {old.state !== 'trash' && (
              <>
                <Icon
                  icon={Trash2}
                  title="Chuyển vào thùng rác"
                  onClick={() => {
                    if (confirm('Chuyển câu hỏi vào thùng rác?')) status('trash')
                  }}
                />
                <Btn icon={Pencil} onClick={() => setEdit(true)}>
                  Chỉnh sửa
                </Btn>
              </>
            )}
            {old.state === 'draft' ? (
              <Btn
                icon={Check}
                kind="primary"
                onClick={() => status('approved')}
                disabled={!reviewed || !rights || !old.answer.trim()}
              >
                Phê duyệt
              </Btn>
            ) : old.state === 'approved' ? (
              <Btn icon={Pause} onClick={() => status('blocked')}>
                Tạm ngưng
              </Btn>
            ) : (
              <Btn icon={RotateCcw} onClick={() => status('draft')}>
                Khôi phục để duyệt
              </Btn>
            )}
          </div>
        </>
      )}
    </Modal>
  )
}
export function QuestionBody({ q }) {
  return (
    <>
      <Rich text={q.text} />
      {q.options.length > 0 && (
        <div className="answers">
          {q.options.map((o, j) => (
            <div key={j}>
              <b>{'ABCD'[j]}. </b>
              <Rich text={o} />
            </div>
          ))}
        </div>
      )}
    </>
  )
}

export function Tree() {
  const { s, run, go, modal } = useBank()
  const [selected, select] = useState('g9'),
    [draft, setDraft] = useState(null),
    [search, setSearch] = useState('')
  const [open, setOpen] = useState(
    pathOf(s.nodes, s.nodes.find((n) => n.name === 'Tổng bình phương hai nghiệm')?.id || 'g9').map(
      (n) => n.id,
    ),
  )
  const n = find(s.nodes, selected) || s.nodes[0]
  const childrenOf = (id) => s.nodes.filter((t) => t.parent === id)
  const qs = s.questions.filter(
    (q) => q.state !== 'trash' && pathOf(s.nodes, q.node).some((t) => t.id === n.id),
  )
  const pick = (t) => {
    select(t.id)
    setOpen([...new Set([...open, ...pathOf(s.nodes, t.id).map((v) => v.id)])])
  }
  function tree(t, depth) {
    const children = childrenOf(t.id),
      expanded = open.includes(t.id)
    return (
      <React.Fragment key={t.id}>
        <button
          className={'node ' + (n.id === t.id ? 'chosen' : '')}
          style={{ paddingLeft: depth * 15 + 8 }}
          onClick={() => {
            select(t.id)
            setOpen(expanded ? open.filter((i) => i !== t.id) : [...open, t.id])
          }}
        >
          {children.length ? (
            expanded ? (
              <ChevronDown size={14} />
            ) : (
              <ChevronRight size={14} />
            )
          ) : (
            <span style={{ width: 14 }} />
          )}
          {expanded ? <FolderOpen size={17} /> : <Folder size={17} />}
          <span>{t.name}</span>
        </button>
        {expanded && children.map((c) => tree(c, depth + 1))}
      </React.Fragment>
    )
  }
  async function save(e) {
    e.preventDefault()
    const next = await run('node', draft, 'Đã lưu thư mục')
    if (next) {
      const id = draft.id || next.nodes.at(-1).id
      select(id)
      setOpen([...open, ...pathOf(next.nodes, id).map((t) => t.id)])
      setDraft(null)
      setSearch('')
    }
  }
  const remove = async () => {
    if (
      confirm('Xóa thư mục trống này?') &&
      (await run('removeNode', { id: n.id }, 'Đã xóa thư mục'))
    )
      select(n.parent)
  }
  return (
    <div className="stack">
      <Head title="Cây kiến thức" sub="Chọn một thư mục để quản lý dạng toán, mô tả và câu hỏi.">
        <Btn
          icon={FolderPlus}
          kind="primary"
          onClick={() => setDraft({ parent: n.id, name: '', desc: '' })}
        >
          Thêm thư mục con
        </Btn>
      </Head>
      <div className="treegrid">
        <Panel cls="tree">
          <SearchBox value={search} onChange={setSearch} placeholder="Tìm thư mục…" />
          <div>
            {search
              ? s.nodes
                  .filter((t) => norm(t.name).includes(norm(search)))
                  .map((t) => (
                    <button
                      className="node"
                      key={t.id}
                      onClick={() => {
                        pick(t)
                        setSearch('')
                      }}
                    >
                      {pathOf(s.nodes, t.id)[0].name} · {t.name}
                    </button>
                  ))
              : childrenOf(null).map((t) => tree(t, 0))}
          </div>
        </Panel>
        <Panel>
          <div className="pad stack">
            <p>
              {pathOf(s.nodes, n.id)
                .map((t) => t.name)
                .join(' / ')}
            </p>
            <div className="row">
              <h2>{n.name}</h2>
              {n.parent && (
                <>
                  <Icon icon={Pencil} title="Đổi tên hoặc di chuyển" onClick={() => setDraft(n)} />
                  <Icon icon={Trash2} title="Xóa thư mục trống" onClick={remove} />
                </>
              )}
            </div>
            {n.desc && <p>{n.desc}</p>}
            <div className="row">
              <Btn icon={Plus} onClick={() => modal({ kind: 'question', node: n.id })}>
                Thêm câu hỏi
              </Btn>
              <Btn onClick={() => go('bank/' + n.id)}>
                Xem {qs.length} câu hỏi <ArrowRight size={15} />
              </Btn>
            </div>
            {childrenOf(n.id).map((t) => (
              <button className="subnode" onClick={() => pick(t)} key={t.id}>
                <Folder size={18} />
                {t.name}
                <ChevronRight size={16} />
              </button>
            ))}
            {!childrenOf(n.id).length && (
              <p>
                {qs.filter((q) => q.state === 'approved').length} câu đã được duyệt tại dạng toán
                này.
              </p>
            )}
          </div>
        </Panel>
      </div>
      {draft && (
        <Modal
          close={() => setDraft(null)}
          title={draft.id ? 'Chỉnh sửa thư mục' : 'Thêm thư mục con'}
        >
          <form onSubmit={save} className="stack">
            <Field label="Thư mục cha">
              <Topic value={draft.parent} onChange={(parent) => setDraft({ ...draft, parent })} />
            </Field>
            <Field label="Tên thư mục">
              <input
                required
                maxLength={140}
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </Field>
            <Field label="Mô tả, dấu hiệu nhận biết và phương pháp giải">
              <textarea
                rows="3"
                value={draft.desc}
                onChange={(e) => setDraft({ ...draft, desc: e.target.value })}
              />
            </Field>
            <FormButtons label="Lưu thư mục" close={() => setDraft(null)} />
          </form>
        </Modal>
      )}
    </div>
  )
}

const sizeLabel = (bytes) =>
  new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(
    bytes >= 1e9 ? bytes / 1e9 : bytes / 1e6,
  ) + (bytes >= 1e9 ? ' GB' : ' MB')
const formatCount = (value) => value.toLocaleString('vi-VN')

export function SourceInput({ onParse, exam = false, nextSection = 0 }) {
  const { s, storageBytes, user, run } = useBank()
  const [grade, setGrade] = useState('g9'),
    [raw, setRaw] = useState(''),
    [file, setFile] = useState(null)
  const [from, start] = useState(''),
    [to, end] = useState(''),
    [result, setResult] = useState(null),
    [index, setIndex] = useState(0)
  const [progress, report] = useState(null),
    [error, warn] = useState(''),
    [preview, show] = useState(0)
  const current = useRef(null)
  const loading = !!progress
  const isPDF = file?.name.toLowerCase().endsWith('.pdf')
  const visible = 60_000
  const pageCount = Math.max(1, Math.ceil(raw.length / visible))
  const page = Math.min(preview, pageCount - 1)
  const offset = page * visible
  const parts = result?.parts || []
  useEffect(() => () => current.current?.abort(), [])
  useEffect(() => {
    if (nextSection && index + 1 < parts.length) choose(index + 1)
  }, [nextSection])
  async function perform(fn) {
    current.current?.abort()
    const job = new AbortController()
    current.current = job
    const update = (p) => {
      if (!job.signal.aborted) report(p)
    }
    warn('')
    update({ label: 'Đang chuẩn bị tài liệu', percent: 0 })
    try {
      await fn(job.signal, update)
    } catch (err) {
      if (!job.signal.aborted) warn(err.message || 'Lỗi đọc tệp. Hãy chọn lại tài liệu.')
    } finally {
      if (current.current === job) {
        current.current = null
        report(null)
      }
    }
  }
  function load(f, files = [f], forceOcr = false) {
    if (!f || loading) return
    const pdf = f.name.toLowerCase().endsWith('.pdf')
    if (
      pdf &&
      ((from && (!Number.isInteger(+from) || +from < 1)) ||
        (to && (!Number.isInteger(+to) || +to < Number(from || 1))))
    ) {
      warn('Kiểm tra trang đầu và trang cuối của PDF.')
      return
    }
    setFile(f)
    setResult(null)
    setRaw('')
    setIndex(0)
    show(0)
    perform(async (signal, update) => {
      const data = await readFile(f, {
        signal,
        report: update,
        files,
        forceOcr,
        first: Number(from || 1),
        last: Number(to || 0),
        exam,
      })
      const text = await data.parts[0].text.text()
      signal.throwIfAborted()
      setResult(data)
      setRaw(text)
    })
  }
  function choose(i) {
    if (loading || !parts[i]) return
    perform(async (signal) => {
      const text = await parts[i].text.text()
      signal.throwIfAborted()
      setRaw(text)
      setIndex(i)
      show(0)
    })
  }
  function parse() {
    perform(async (signal, update) => {
      update({ label: 'Đang tách câu hỏi', percent: 0 })
      await new Promise((r) => setTimeout(r, 25))
      signal.throwIfAborted()
      const list = parseQuestions(raw)
      const cap = exam ? 150 : MAX_QUESTIONS
      if (!list.length || list.length > cap)
        throw Error('Chọn từ 1 đến ' + formatCount(cap) + ' câu trong một phần.')
      const suggest = makeSuggest(grade, s)
      const mapped = []
      for (const [i, q] of list.entries()) {
        if (i % 100 === 0) {
          update({
            label: 'Đang phân loại ' + formatCount(i) + ' / ' + formatCount(list.length) + ' câu',
            percent: Math.floor((i * 100) / list.length),
          })
          await new Promise((r) => setTimeout(r, 0))
          signal.throwIfAborted()
        }
        if (
          !q.text ||
          q.text.length > 20000 ||
          q.solution.length > 20000 ||
          q.answer.length > 4000 ||
          q.options.some((o) => o.length > 4000)
        )
          throw Error(
            'Kiểm tra câu thứ ' +
              (i + 1) +
              '. Mỗi câu cần nội dung, tối đa 20.000 ký tự cho đề hoặc lời giải và 4.000 ký tự cho đáp án hoặc mỗi lựa chọn. Hãy kiểm tra cách đánh số “Câu 1.”.',
          )
        mapped.push(suggest({ ...q, source: file?.name || 'Văn bản dán' }))
      }
      if (exam && user.role !== 'admin') {
        const hints = await run('suggest', { grade, items: mapped.map((q) => q.text) })
        signal.throwIfAborted()
        if (!hints) return
        hints.forEach((hint, i) => {
          Object.assign(mapped[i], hint)
          if (hint.short && mapped[i].type === 'essay') mapped[i].type = 'short'
        })
      }
      const minutes = Number(raw.match(/thời gian(?: làm bài)?\s*[:.]?\s*(\d{1,3})\s*phút/iu)?.[1])
      onParse(mapped, grade, {
        index,
        total: parts.length,
        minutes: minutes >= 1 && minutes <= 360 ? minutes : null,
      })
    })
  }
  return (
    <Panel>
      <div className="pad stack">
        <label
          className={'upload' + (loading ? ' reading' : '')}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            load(e.dataTransfer.files[0], Array.from(e.dataTransfer.files))
          }}
        >
          <FileUp size={31} />
          <strong>{file ? file.name : 'Chọn hoặc thả tệp vào đây'}</strong>
          {file && (
            <span>
              {sizeLabel(file.size)}{' '}
              {result?.pages
                ? ` · Trang ${result.first}–${result.end} trong ${formatCount(result.pages)} trang`
                : ''}
            </span>
          )}
          <p>Word (.docx), PDF, TXT hoặc ảnh JPG, PNG, WebP · Tối đa 2 GB mỗi tệp</p>
          <input
            hidden
            disabled={loading}
            type="file"
            multiple
            accept=".docx,.pdf,.txt,.jpeg,.jpg,.png,.webp"
            onChange={(e) => {
              load(e.target.files[0], Array.from(e.target.files))
              e.target.value = ''
            }}
          />
        </label>
        {progress && (
          <div className="notice" role="status">
            <div className="row">
              <b>
                {progress.label} · {progress.percent}%
              </b>
              <Btn className="push" onClick={() => current.current?.abort()}>
                Hủy
              </Btn>
            </div>
            <progress max="100" value={progress.percent} />
          </div>
        )}
        {error && (
          <div role="alert" className="file-error">
            {error}
          </div>
        )}
        {(!file || isPDF) && (
          <details className="pdf-range" open={isPDF || undefined}>
            <summary>
              Chọn khoảng trang PDF <small>· Mặc định đọc toàn bộ</small>
            </summary>
            <div className="row">
              <Field label="Từ trang">
                <input
                  type="number"
                  min="1"
                  disabled={loading}
                  placeholder="1"
                  value={from}
                  onChange={(e) => start(e.target.value)}
                />
              </Field>
              <Field label="Đến trang">
                <input
                  type="number"
                  min="1"
                  disabled={loading}
                  placeholder="Trang cuối"
                  value={to}
                  onChange={(e) => end(e.target.value)}
                />
              </Field>
              {isPDF && (
                <Btn disabled={loading} onClick={() => load(file)}>
                  Đọc lại các trang
                </Btn>
              )}
            </div>
          </details>
        )}
        {isPDF && (
          <div>
            <Btn disabled={loading} onClick={() => load(file, [file], true)}>
              Đọc lại bằng OCR
            </Btn>{' '}
            <small>Dùng khi PDF có ảnh kèm ít chữ.</small>
          </div>
        )}
        {!!result?.ocr && (
          <div className="notice">
            <b>Đã nhận dạng {result.ocr} trang bằng OCR.</b> Kiểm tra số mũ, dấu, phân số và các đáp
            án A–D trước khi tiếp tục.{result.photos && <p>{result.photos.join(' · ')}</p>}
          </div>
        )}
        {!!result?.skipped && (
          <div className="file-error">
            {formatCount(result.skipped)} trang chưa lấy được chữ. Hãy kiểm tra trang trống hoặc bổ
            sung chữ bị thiếu bên dưới.
          </div>
        )}
        {parts.length > 1 && (
          <div className="notice stack">
            <b>Tài liệu được chia thành {parts.length} phần</b>
            <p>
              {exam
                ? 'Chọn một phần tối đa 150 câu để phân tích.'
                : 'Nhập lần lượt từng phần. Sau khi lưu, bạn có thể tiếp tục với phần kế tiếp.'}{' '}
              Đổi phần sẽ bỏ nội dung sửa chưa lưu.
            </p>
            <Select
              aria="Phần tài liệu"
              value={index}
              disabled={loading}
              items={parts.map((part, i) => [
                i,
                'Phần ' + (i + 1) + (part.count ? ' · ' + formatCount(part.count) + ' câu' : ''),
              ])}
              onChange={(v) => choose(+v)}
            />
          </div>
        )}
        {!exam && Number.isFinite(storageBytes) && (
          <div className="storage-info">
            <span>Dung lượng kho đã dùng</span>
            <b>
              {(storageBytes / 1048576).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} / 128
              MiB
            </b>
          </div>
        )}
        <p>
          Có thể chọn nhiều ảnh theo thứ tự trang. Tệp được đọc trên thiết bị, văn bản dùng để đối
          chiếu với kho. Kiểm tra công thức và hình vẽ. Mỗi câu bắt đầu ở dòng mới bằng “Câu 1.”
          hoặc “Bài 1.”.
        </p>
        <Field label="Nội dung trích xuất hoặc văn bản tự dán">
          <textarea
            rows="8"
            disabled={loading}
            value={raw.slice(offset, offset + visible)}
            onChange={(e) =>
              setRaw(raw.slice(0, offset) + e.target.value + raw.slice(offset + visible))
            }
            placeholder={
              'Câu 1. Tìm giá trị của $x$ biết $x+2=5$.\nĐáp án: 3\nLời giải: Trừ 2 hai vế.\nCâu 2. ...'
            }
          />
        </Field>
        {pageCount > 1 && (
          <div className="row">
            <Icon
              title="Văn bản trước"
              icon={ArrowLeft}
              disabled={!page || loading}
              onClick={() => show(page - 1)}
            />
            Đoạn {page + 1} / {pageCount}{' '}
            <Icon
              title="Văn bản sau"
              icon={ArrowRight}
              disabled={loading || page === pageCount - 1}
              onClick={() => show(page + 1)}
            />
            <p>Sẽ tách câu từ tất cả các đoạn trong phần này.</p>
          </div>
        )}
        <div className="row">
          <Grade value={grade} onChange={setGrade} />
          <Btn disabled={loading || !raw.trim()} kind="primary" onClick={parse}>
            {exam ? 'Phân tích đề mẫu' : 'Tách câu hỏi'}
            <ArrowRight size={16} />
          </Btn>
        </div>
      </div>
    </Panel>
  )
}
export function AILabels({ items, update, grade }) {
  const { run, ai } = useBank(),
    [aiUsed, setUsed] = useState(false)
  async function label() {
    if (
      !confirm(
        'Gửi nội dung các câu và danh mục kiến thức của lớp đã chọn đến OpenAI để gắn nhãn? Có phí API. Hãy loại bỏ dữ liệu cá nhân trước.',
      )
    )
      return
    const labels = await run('classify', { grade, items: items.map((q) => q.text || q.original) })
    if (labels) {
      update(items.map((q, i) => ({ ...q, ...labels[i] })))
      setUsed(true)
    }
  }
  return (
    <div className="notice stack">
      <p>
        {aiUsed ? 'AI đã đề xuất nhãn.' : 'Gợi ý dựa trên từ khóa trong đề và kho đã duyệt.'} Hãy
        kiểm tra lại từng dạng toán, hình thức và mức độ.
      </p>
      {ai && (
        <div>
          <Btn icon={Sparkles} onClick={label}>
            {items.some((q) => q.original) ? 'Phân loại bằng AI' : 'Phân loại trang này bằng AI'}
          </Btn>
        </div>
      )}
    </div>
  )
}

export function ImportPage() {
  const { run, s, go, toast, busy } = useBank()
  const [items, update] = useState(null),
    [grade, setGrade] = useState(''),
    [offset, setOffset] = useState(0)
  const [part, setPart] = useState({}),
    [nextSection, next] = useState(0)
  const start = Math.min(offset, Math.max(0, Math.floor(((items?.length || 0) - 1) / 10) * 10))
  const visible = items?.slice(start, start + 10)
  function jump(n) {
    setOffset(n)
    window.scrollTo(0, 0)
  }
  async function save() {
    const result = await run('import', { list: items })
    if (result) {
      const added = result.questions.length - s.questions.length
      toast(`Đã nhập ${added} câu chờ duyệt, bỏ qua ${items.length - added} câu trùng.`)
      if (part.index + 1 < part.total) {
        update(null)
        next((v) => v + 1)
        jump(0)
      } else go('review')
    }
  }
  function parse(list, g, meta) {
    update(list)
    setGrade(g)
    setPart(meta)
    jump(0)
  }
  return (
    <div className="stack">
      <Head
        title="Nhập tài liệu"
        sub="Tách câu từ tài liệu của bạn và chuyển vào danh sách chờ duyệt."
      >
        {items && (
          <Btn
            onClick={() => {
              update(null)
              jump(0)
            }}
          >
            Quay lại tài liệu
          </Btn>
        )}
      </Head>
      <div hidden={!!items}>
        <SourceInput onParse={parse} nextSection={nextSection} />
      </div>
      {items && (
        <>
          <AILabels
            key={start}
            items={visible}
            update={(values) =>
              update([...items.slice(0, start), ...values, ...items.slice(start + 10)])
            }
            grade={grade}
          />
          {items.length > 10 && (
            <div className="row">
              <Btn disabled={!start} onClick={() => jump(start - 10)} icon={ArrowLeft}>
                Trang trước
              </Btn>
              <strong>
                Câu {start + 1}–{Math.min(start + 10, items.length)} / {formatCount(items.length)}
              </strong>
              <Btn disabled={start + 10 >= items.length} onClick={() => jump(start + 10)}>
                Trang sau <ArrowRight size={16} />
              </Btn>
              <Btn disabled={start + 10 >= items.length} onClick={() => jump(items.length - 1)}>
                Trang cuối
              </Btn>
              <p>Nhập chờ duyệt sẽ lưu tất cả các trang trong phần đang chọn.</p>
            </div>
          )}
          <Panel
            title={
              (part.total > 1 ? `Phần ${part.index + 1}/${part.total} · ` : '') +
              formatCount(items.length) +
              ' câu đã tách'
            }
            extra={
              <Btn
                icon={CheckCircle2}
                kind="primary"
                disabled={!items.length || busy}
                onClick={save}
              >
                {busy ? 'Đang xử lý…' : 'Nhập chờ duyệt'}
              </Btn>
            }
          >
            {visible.map((q, k) => {
              const i = start + k
              return (
                <div className="pad stack divider" key={i}>
                  <div className="row">
                    <strong>Câu {i + 1}</strong>
                    <Icon
                      icon={Trash2}
                      title="Bỏ câu"
                      onClick={() => update(items.filter((_, j) => i !== j))}
                    />
                  </div>
                  <QuestionBody q={q} />
                  <p>Đáp án · {q.answer || 'Cần bổ sung khi kiểm duyệt'}</p>
                  <QFields
                    grade={grade}
                    q={q}
                    patch={(patch) =>
                      update(items.map((t, j) => (j === i ? { ...q, ...patch } : t)))
                    }
                  />
                </div>
              )
            })}
          </Panel>
        </>
      )}
    </div>
  )
}

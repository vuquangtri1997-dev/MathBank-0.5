import React, { useState } from 'react'
import {
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  Printer,
  Download,
  Save,
  Replace,
  RefreshCw,
  ArrowRight,
  Layers3,
  FileUp,
  FileText,
  Play,
  BookOpen,
  FolderOpen,
} from 'lucide-react'
import {
  Btn,
  Icon,
  Panel,
  Head,
  Field,
  Topic,
  Level,
  Type,
  Tick,
  Empty,
  Rich,
  Grade,
  find,
  levels,
  types,
  useBank,
} from './ui.jsx'
import { pathOf, wordExam, download } from './documents.js'
import { bankRequest } from './api.js'
import { QuestionBody, SourceInput, AILabels } from './bank.jsx'

function Overview({ rows }) {
  const { s } = useBank()
  const groups = new Map()
  const totals = [0, 0, 0, 0]
  for (const r of rows) {
    const key = JSON.stringify([r.node, r.type])
    if (!groups.has(key))
      groups.set(key, {
        topic: pathOf(s.nodes, r.node).at(-1)?.name,
        type: r.type,
        values: [0, 0, 0, 0],
      })
    groups.get(key).values[r.level] += r.count
    totals[r.level] += r.count
  }
  const sum = (values) => values.reduce((a, b) => a + b, 0)
  return (
    <Panel title="Ma trận ôn tập" extra={<strong>{sum(totals)} câu</strong>}>
      <div className="smallMatrix">
        {Array.from(groups, ([id, r]) => (
          <div className="pad divider" key={id}>
            <h3>{r.topic}</h3>
            <p>
              {types[r.type]} · {sum(r.values)} câu
            </p>
            <div className="row">
              {r.values.map((v, i) =>
                v > 0 ? (
                  <span className="scoreChip checked" key={i}>
                    {levels[i]} · {v}
                  </span>
                ) : null,
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="overviewTable">
        <table>
          <thead>
            <tr>
              <th>Dạng toán</th>
              <th>Hình thức</th>
              {levels.map((level) => (
                <th key={level}>{level}</th>
              ))}
              <th>Tổng</th>
            </tr>
          </thead>
          <tbody>
            {Array.from(groups, ([id, r]) => (
              <tr key={id}>
                <td>{r.topic}</td>
                <td>{types[r.type]}</td>
                {r.values.map((v, i) => (
                  <td key={i}>{v || '–'}</td>
                ))}
                <td>
                  <b>{sum(r.values)}</b>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={2}>Tổng số câu</td>
              {totals.map((v, i) => (
                <td key={i}>{v}</td>
              ))}
              <td>{sum(totals)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="pad">
        Sửa từng dòng bên dưới để cập nhật bảng. Kiểm tra dạng toán và mức độ trước khi tạo đề.
      </p>
    </Panel>
  )
}
export function Builder({ student = false }) {
  const { s, arg, run, go, busy } = useBank()
  const m = find(s.matrices, arg)
  const [mode, change] = useState(arg === 'sample' ? 'sample' : 'matrix')
  const firstGrade = m ? pathOf(s.nodes, m.rows[0].node)[0].id : 'g9'
  const [matrixGrade, setGrade] = useState(firstGrade),
    [sampleGrade, setSampleGrade] = useState('g9')
  const grade = mode === 'matrix' ? matrixGrade : sampleGrade
  const [name, setName] = useState(m?.name || 'Đề luyện tập môn Toán'),
    [minutes, setMinutes] = useState(m?.minutes || 45),
    [copies, setCopies] = useState(1)
  const example = (g, omit = []) => {
    const list = s.questions.filter(
      (q) => q.state === 'approved' && pathOf(s.nodes, q.node)[0].id === g,
    )
    const q = list.find((q) => !omit.includes(q.node)) || list[0]
    return { node: q?.node || g, type: q?.type || 'essay', level: q?.level ?? 1, count: 1 }
  }
  const [rows, update] = useState(m?.rows || [example(firstGrade)])
  const [sample, setSample] = useState(null)
  const active = mode === 'matrix' ? rows : sample
  const set = mode === 'matrix' ? update : setSample
  const patch = (i, v) => set(active.map((r, j) => (j === i ? { ...r, ...v } : r)))
  const editing = mode === 'matrix' && m
  function move(i, step) {
    const copy = active.slice()
    copy.splice(i + step, 0, ...copy.splice(i, 1))
    set(copy)
  }
  async function send(action) {
    if (
      action === 'editMatrix' &&
      !confirm('Lưu thay đổi vào ma trận này? Các đề đã tạo vẫn giữ nguyên.')
    )
      return
    const next = await run(
      action,
      {
        name,
        minutes,
        rows: active.map((r) => ({ ...r, original: r.original || '' })),
        copies,
        matrixId: editing ? m.id : undefined,
      },
      action !== 'generate' ? 'Đã lưu ma trận' : 'Đã tạo ' + copies + ' đề thi',
    )
    if (next && !student)
      go(action !== 'generate' ? 'matrix' : copies === 1 ? 'exams/' + next.exams[0].id : 'exams')
  }
  const total = active?.reduce((sum, t) => sum + t.count, 0)
  return (
    <div className="stack">
      {!student && (
        <>
          <Head
            title={editing ? 'Chỉnh sửa ma trận' : 'Tạo đề thi'}
            sub="Chỉ chọn câu đã duyệt có quyền sử dụng và khớp đúng từng dòng."
          />
          <div className="tabs">
            <button className={mode === 'matrix' ? 'on' : ''} onClick={() => change('matrix')}>
              <Layers3 size={17} />
              Theo ma trận
            </button>
            <button
              className={mode === 'sample' ? 'on' : ''}
              onClick={() => {
                change('sample')
              }}
            >
              <FileUp size={17} />
              Theo đề mẫu
            </button>
          </div>
        </>
      )}
      {!active ? (
        <SourceInput
          exam
          onParse={(list, g, meta) => {
            if (meta?.minutes) setMinutes(meta.minutes)
            setSampleGrade(g)
            setSample(
              list.map((t) => ({
                node: t.node,
                type: t.type,
                level: t.level,
                original: t.text,
                count: 1,
              })),
            )
          }}
        />
      ) : (
        <>
          <Panel title="Thông tin đề">
            <div className={student ? 'pad info practiceInfo' : 'pad info'}>
              <Field label="Tên đề thi">
                <input value={name} maxLength={145} onChange={(e) => setName(e.target.value)} />
              </Field>
              <Field label="Lớp">
                {mode === 'matrix' ? (
                  <Grade
                    value={grade}
                    onChange={(v) => {
                      if (confirm('Đổi lớp và thiết lập lại các dòng ma trận?')) {
                        setGrade(v)
                        update([example(v)])
                      }
                    }}
                  />
                ) : (
                  <input readOnly value={grade.slice(1)} />
                )}
              </Field>
              <Field label="Thời gian (phút)">
                <input
                  min="1"
                  max="360"
                  type="number"
                  value={minutes || ''}
                  onChange={(e) => setMinutes(+e.target.value)}
                />
              </Field>
              {!student && (
                <Field label="Số đề (1–10)">
                  <input
                    min="1"
                    max="10"
                    type="number"
                    value={copies || ''}
                    onChange={(e) => setCopies(+e.target.value)}
                  />
                </Field>
              )}
            </div>
          </Panel>
          <Overview rows={active} />
          {mode === 'sample' && <AILabels items={active} update={set} grade={grade} />}
          <Panel
            title="Ma trận chi tiết"
            extra={
              mode === 'sample' ? (
                <Btn onClick={() => setSample(null)}>Đổi đề mẫu</Btn>
              ) : (
                <Btn icon={FolderOpen} onClick={() => go('matrix')}>
                  Ma trận đã lưu
                </Btn>
              )
            }
          >
            {active.map((r, i) => {
              const matches = (q) => q.node === r.node && q.type === r.type && q.level === r.level
              const needed = active.filter(matches).reduce((n, x) => n + x.count, 0) * copies
              const available = student
                ? s.counts.find(matches)?.count || 0
                : s.questions.filter(
                    (q) =>
                      q.node === r.node &&
                      q.state === 'approved' &&
                      q.rights &&
                      q.level === r.level &&
                      q.type === r.type,
                  ).length
              return (
                <div key={i} className="pad divider stack">
                  <div className="row">
                    <b>Dòng {i + 1}</b>
                    <span className={available < needed ? 'warn' : 'success'}>
                      {available} câu khớp trong kho{' '}
                      {available < needed && '· Cần ' + needed + ' câu cho cùng tiêu chí'}
                    </span>
                    <div className="push row">
                      <Icon
                        icon={ArrowUp}
                        title="Chuyển dòng lên"
                        disabled={i === 0}
                        onClick={() => move(i, -1)}
                      />
                      <Icon
                        icon={ArrowDown}
                        title="Chuyển dòng xuống"
                        disabled={i === active.length - 1}
                        onClick={() => move(i, 1)}
                      />
                      <Icon
                        icon={Trash2}
                        title="Xóa dòng"
                        disabled={
                          student &&
                          !!r.original &&
                          active.filter((row) => row.original).length === 1
                        }
                        onClick={() => set(active.filter((_, j) => i !== j))}
                      />
                    </div>
                  </div>
                  {r.original && (
                    <div className="mathbox">
                      <Rich text={r.original} />
                    </div>
                  )}
                  <Field label="Dạng toán · Chọn đúng thư mục chứa câu hỏi">
                    <Topic value={r.node} grade={grade} onChange={(node) => patch(i, { node })} />
                  </Field>
                  <div className="three">
                    <Field label="Hình thức">
                      <Type value={r.type} onChange={(type) => patch(i, { type })} />
                    </Field>
                    <Field label="Mức độ">
                      <Level value={r.level} onChange={(level) => patch(i, { level })} />
                    </Field>
                    <Field label="Số câu">
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={r.count || ''}
                        onChange={(e) => patch(i, { count: +e.target.value })}
                      />
                    </Field>
                  </div>
                </div>
              )
            })}
            <div className="pad">
              <Btn
                icon={Plus}
                onClick={() =>
                  set([
                    ...active,
                    example(
                      grade,
                      active.map((t) => t.node),
                    ),
                  ])
                }
              >
                Thêm dòng
              </Btn>
            </div>
          </Panel>
          <div className="row">
            <strong>{total} câu / đề</strong>
            {total > 150 && <span className="warn">Mỗi đề tối đa 150 câu. Hãy giảm số lượng.</span>}
            <div className="push row">
              {!student && (
                <>
                  {' '}
                  {editing && (
                    <Btn
                      kind="primary"
                      icon={Save}
                      disabled={!active.length || !name.trim() || !minutes}
                      onClick={() => send('editMatrix')}
                    >
                      Cập nhật ma trận
                    </Btn>
                  )}{' '}
                  <Btn
                    icon={Save}
                    disabled={!active.length || !name.trim() || !minutes}
                    onClick={() => send('matrix')}
                  >
                    {editing ? 'Lưu thành bản mới' : 'Lưu ma trận'}
                  </Btn>
                </>
              )}
              <Btn
                kind="primary"
                icon={Layers3}
                disabled={
                  busy || !active.length || !name.trim() || !minutes || !copies || total > 150
                }
                onClick={() => send('generate')}
              >
                {student ? 'Tạo đề tự luyện' : 'Tạo ' + (copies || 0) + ' đề'}
              </Btn>
            </div>
          </div>
          <p>
            Mỗi nội dung chỉ được chọn một lần trong đợt tạo. Hệ thống bỏ qua đề bài trùng văn bản
            với mẫu.{' '}
            {student
              ? 'Bạn có thể xem lời giải sau khi nộp bài.'
              : 'Ma trận lưu tiêu chí và phần văn bản đã chuẩn hóa để tránh lấy lại câu mẫu.'}
          </p>
        </>
      )}
    </div>
  )
}

export function Library() {
  const { s, page, go, arg, run } = useBank()
  const matrix = page === 'matrix',
    collection = matrix ? 'matrices' : 'exams'
  const exam = !matrix && find(s.exams, arg)
  if (exam) return <Exam e={exam} />
  return (
    <div className="stack">
      <Head
        title={matrix ? 'Ma trận đề' : 'Đề đã tạo'}
        sub={
          matrix
            ? 'Bấm Dùng ma trận để sửa, lưu thay đổi hoặc tạo đề mới.'
            : 'Xem lại đề, đổi câu, tải Word hoặc in thành PDF.'
        }
      >
        <Btn kind="primary" icon={Plus} onClick={() => go('build')}>
          Tạo đề thi
        </Btn>
      </Head>
      <Panel>
        {!s[collection].length ? (
          <Empty>
            {matrix ? 'Bạn chưa lưu ma trận nào.' : 'Kho chưa có đề thi.'}
            <Btn onClick={() => go('build')}>Mở trình tạo đề</Btn>
          </Empty>
        ) : (
          s[collection].map((item) => (
            <div className="pad row divider library" key={item.id}>
              <span className="tile">
                <FileText size={22} />
              </span>
              <div>
                <h3>{item.name}</h3>
                <p>
                  {item.rows.reduce((sum, r) => sum + r.count, 0)} câu · {item.minutes} phút{' '}
                  {item.created && ' · ' + new Date(item.created).toLocaleDateString('vi-VN')}
                  {item.invalid && ' · Đã ngừng sử dụng'}
                </p>
              </div>
              <div className="push row">
                <Btn onClick={() => go((matrix ? 'build/' : 'exams/') + item.id)}>
                  {matrix ? 'Dùng ma trận' : 'Xem đề'}
                  <ArrowRight size={15} />
                </Btn>
                <Icon
                  icon={Trash2}
                  title="Xóa"
                  onClick={() => {
                    if (confirm('Xóa “' + item.name + '”?'))
                      run('remove', { collection, id: item.id }, 'Đã xóa')
                  }}
                />
              </div>
            </div>
          ))
        )}
      </Panel>
    </div>
  )
}
export function Exam({ e }) {
  const { s, run, go, scope, revision, toast } = useBank()
  const [keys, show] = useState(false),
    [practice, start] = useState(false),
    [answers, set] = useState({}),
    [done, submit] = useState(false)
  const qs = e.ids.map((id) => find(s.questions, id))
  if (e.invalid || qs.some((q) => q?.state !== 'approved' || !q.rights))
    return (
      <Panel>
        <Empty>
          Đề đã ngừng sử dụng do có câu hỏi thay đổi. Hãy tạo đề mới.
          <Btn onClick={() => go('build')}>Tạo đề</Btn>
        </Empty>
      </Panel>
    )
  const scored = qs.filter((q) => q.type === 'mc')
  async function output(word) {
    try {
      const data = await bankRequest(scope)
      if (data.revision !== revision)
        return toast('Dữ liệu đã thay đổi. Hãy tải lại trang trước khi xuất.', true)
      if (word) download(wordExam(e, qs, keys), 'MathBank-' + e.id.slice(0, 7) + '.docx')
      else window.print()
    } catch {
      toast('Không thể kiểm tra dữ liệu trước khi xuất.', true)
    }
  }
  return (
    <div className="stack exam">
      <div className="row noprint">
        <Btn onClick={() => go('exams')}>Danh sách đề</Btn>
        <div className="push row">
          <Btn
            icon={BookOpen}
            onClick={() => {
              start(!practice)
              show(false)
              set({})
              submit(false)
            }}
          >
            {practice ? 'Thoát làm thử' : 'Làm thử'}
          </Btn>
          {!practice && (
            <>
              <Btn icon={Download} onClick={() => output(true)}>
                Word
              </Btn>
              <Btn icon={Printer} kind="primary" onClick={() => output(false)}>
                In / Lưu PDF
              </Btn>
            </>
          )}
        </div>
      </div>
      {!practice && (
        <div className="noprint stack">
          <Tick value={keys} onChange={show}>
            Kèm đáp án và lời giải
          </Tick>
          <p>
            Word chuyển các công thức cơ bản sang Equation, giữ mã LaTeX khi chưa hỗ trợ. Chọn In /
            Lưu PDF để giữ cách hiển thị công thức như bên dưới.
          </p>
        </div>
      )}
      {practice && (
        <div className="notice noprint">
          {done
            ? `Đúng ${scored.filter((q) => answers[q.id] === q.answer).length}/${scored.length} câu trắc nghiệm. Tự đối chiếu các câu còn lại với lời giải.`
            : 'Chế độ luyện tập trên máy. Chỉ câu trắc nghiệm được chấm tự động.'}
        </div>
      )}
      <article className="sheet">
        <center>
          <h1>{e.name}</h1>
          <p>
            Thời gian làm bài {e.minutes} phút · {e.ids.length} câu
          </p>
        </center>
        <p>
          Họ và tên ...............................................................　 Lớp
          ............
        </p>
        {qs.map((q, i) => (
          <div className="exercise" key={q.id}>
            {!practice && (
              <div className="noprint swap">
                <Icon
                  icon={RefreshCw}
                  title="Đổi câu tương đương"
                  onClick={() => run('swap', { id: e.id, index: i }, 'Đã đổi câu ' + (i + 1))}
                />
              </div>
            )}
            <b>Câu {i + 1}. </b>
            <QuestionBody q={q} />
            {practice && (
              <div className="row noprint">
                {q.type === 'mc' ? (
                  [...'ABCD'].map((c) => (
                    <Btn
                      kind={answers[q.id] === c ? 'primary' : ''}
                      key={c}
                      disabled={done}
                      onClick={() => set({ ...answers, [q.id]: c })}
                    >
                      {c}
                    </Btn>
                  ))
                ) : (
                  <textarea placeholder="Nhập bài làm để tự đối chiếu…" disabled={done} />
                )}
              </div>
            )}
          </div>
        ))}
        {practice && !done && (
          <Btn kind="primary" onClick={() => submit(true)}>
            Nộp bài
          </Btn>
        )}
        {(keys || done) && (
          <div className="solutions">
            <h2>Đáp án và lời giải</h2>
            {qs.map((q, i) => (
              <div className="exercise" key={q.id}>
                <b>Câu {i + 1}. </b>
                <Rich text={q.answer} />
                <div>
                  <Rich text={q.solution} />
                </div>
              </div>
            ))}
          </div>
        )}
      </article>
    </div>
  )
}

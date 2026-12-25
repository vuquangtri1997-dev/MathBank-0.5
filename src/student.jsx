import { StudentLibrary } from './library.jsx'
import { LibraryBig } from 'lucide-react'
import React, { useState, useEffect } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  LogOut,
  BookOpenCheck,
  FileText,
  Files,
  RefreshCcw,
  ScanText,
  Send,
  Target,
  ChevronRight,
} from 'lucide-react'
import { Btn, Icon, Ctx, Head, Panel, Select, Empty, Rich, levels, types } from './ui.jsx'
import { QuestionBody } from './bank.jsx'
import { request } from './api.js'
import { UserButton } from './accounts.jsx'
import { Builder } from './exams.jsx'
import { stamp, result } from './classroom.jsx'
const scopeName = (scope) => (scope === 'demo' ? 'Kho thực hành' : 'Kho chính')
const verdicts = {
  right: 'Đúng',
  wrong: 'Chưa đúng',
  empty: 'Bỏ trống',
  marked: 'Đã đánh dấu cần luyện',
  checked: 'Đã hiểu',
  pending: 'Tự đối chiếu',
}
function PracticeBuilder({ user, start }) {
  const [scope, setScope] = useState('demo'),
    [s, store] = useState(null),
    [error, fail] = useState(''),
    [busy, pending] = useState(false)
  const url = '/practice?scope=' + scope
  useEffect(() => {
    let live = true
    fail('')
    store(null)
    request(url)
      .then((d) => {
        if (live) store({ ...d, questions: [], matrices: [] })
      })
      .catch((e) => {
        if (live) fail(e.message)
      })
    return () => {
      live = false
    }
  }, [scope])
  async function run(action, data) {
    if (busy) return
    pending(true)
    fail('')
    try {
      const response = await request(url, { action, data })
      if (action === 'suggest') return response.result
      await start(response.id)
    } catch (e) {
      fail(e.message)
    } finally {
      pending(false)
    }
  }
  return (
    <div className="stack">
      <Head
        title="Ôn theo đề mẫu"
        sub="Tải đề của trường, kiểm tra ma trận rồi tạo một đề mới để tự luyện."
      >
        <Select
          aria="Kho câu hỏi luyện tập"
          value={scope}
          disabled={busy}
          onChange={(value) => {
            if (confirm('Đổi kho sẽ xóa ma trận đang soạn. Bạn muốn đổi kho?')) setScope(value)
          }}
          items={['demo', 'main'].map((k) => [k, scopeName(k)])}
        />
      </Head>
      {s && (
        <>
          {!s.counts.length && (
            <p className="notice">
              Kho này chưa có câu đã duyệt có thể dùng. Hãy chọn kho khác hoặc nhờ quản lý bổ sung.
            </p>
          )}
          <Ctx.Provider value={{ user, scope, s, arg: 'sample', busy, run, ai: false }}>
            <Builder key={scope} student />
          </Ctx.Provider>
        </>
      )}
      {!s && !error && <p>Đang tải danh mục…</p>}
      {error && (
        <p role="alert" className="formerror">
          {error}
        </p>
      )}
    </div>
  )
}
function ReviewTopics({ topics, retry, open, busy, detail = false }) {
  if (!topics.length)
    return detail ? null : (
      <Panel>
        <Empty>
          Chưa có dạng cần luyện. Khi bạn nộp bài, các câu trắc nghiệm sai, câu bỏ trống và câu tự
          đánh dấu sẽ hiện ở đây.
        </Empty>
      </Panel>
    )
  return (
    <Panel
      title={detail ? 'Dạng cần luyện trong bài này' : 'Dạng cần luyện'}
      extra={<b>{topics.length} nhóm</b>}
    >
      <p className="pad">
        Các câu được nhóm theo dạng toán, hình thức và mức độ. Mỗi lượt luyện thêm có tối đa 3 câu
        mới từ cùng kho.
      </p>
      {topics.map((t) => {
        const path = t.path.split(' › ')
        const labels = [
          t.wrong && t.wrong + ' câu sai',
          t.empty && t.empty + ' bỏ trống',
          t.marked && t.marked + ' tự đánh dấu',
        ].filter(Boolean)
        return (
          <div key={t.task + '-' + t.position} className="topicRow pad divider">
            <div className="topicText">
              <small>
                {scopeName(t.scope)} · {path.slice(0, -1).join(' › ')}
              </small>
              <h3>{path.at(-1)}</h3>
              <p>
                {types[t.type]} · {levels[t.level]}
              </p>
              <div className="row">
                {labels.map((l) => (
                  <span key={l} className="scoreChip wrong">
                    {l}
                  </span>
                ))}
                {!detail && (
                  <button className="textlink" disabled={busy} onClick={() => open(t.task)}>
                    Xem bài <ChevronRight size={15} />
                  </button>
                )}
              </div>
            </div>
            {t.remaining ? (
              <Btn icon={Target} kind="primary" disabled={busy} onClick={() => retry(t)}>
                Luyện thêm {Math.min(3, t.remaining)} câu
              </Btn>
            ) : (
              <small>Chưa có câu mới phù hợp.</small>
            )}
          </div>
        )
      })}
    </Panel>
  )
}

function Library({ list, load, busy }) {
  const [filter, choose] = useState('all')
  const shown = list.filter((t) => filter === 'all' || t.kind === filter)
  return (
    <Panel
      title="Bài tập của tôi"
      extra={
        <Select
          aria="Lọc bài tập"
          value={filter}
          onChange={choose}
          items={[
            ['all', 'Tất cả'],
            ['topic', 'Theo dạng'],
            ['sample', 'Theo đề mẫu'],
            ['retry', 'Ôn lỗi sai'],
          ]}
        />
      }
    >
      {!shown.length ? (
        <Empty>
          {busy ? 'Đang tải…' : 'Chưa có bài ở đây. Chọn dạng toán hoặc tải đề mẫu để bắt đầu.'}
        </Empty>
      ) : (
        shown.map((t) => (
          <div key={t.id} className="row pad divider library">
            <span className="tile">
              <FileText size={22} />
            </span>
            <div>
              <h3>{t.name}</h3>
              <p>
                {t.kind === 'sample'
                  ? 'Theo đề mẫu'
                  : t.kind === 'retry'
                    ? 'Ôn lỗi sai'
                    : 'Luyện theo dạng'}{' '}
                · {scopeName(t.scope)} · {t.count} câu · {t.minutes} phút
              </p>
              <p>
                {result(t)} · {stamp(t.submitted || t.assigned)}
              </p>
            </div>
            <div className="push">
              <Btn disabled={busy} kind={t.submitted ? '' : 'primary'} onClick={() => load(t.id)}>
                {t.submitted ? 'Xem kết quả' : 'Làm bài'}
              </Btn>
            </div>
          </div>
        ))
      )}
    </Panel>
  )
}

export function Student(props) {
  const [page, go] = useState('home'),
    [list, setList] = useState([]),
    [topics, setTopics] = useState([]),
    [task, open] = useState(null),
    [answers, change] = useState([]),
    [error, fail] = useState(''),
    [busy, pending] = useState(true)
  async function load(id, post = false) {
    fail('')
    pending(true)
    try {
      const body = post === true ? { action: 'submit', answers } : post || null
      const data = await request('/tasks' + (id ? '?id=' + encodeURIComponent(id) : ''), body)
      setTopics(data.topics)
      if (id) {
        open(data.task)
        change(data.task.answers || Array(data.task.count).fill(''))
        go('task')
      } else {
        setList(data.tasks)
        open(null)
        go('home')
      }
      if (body?.action !== 'mark') window.scrollTo(0, 0)
    } catch (err) {
      fail(err.message)
      window.scrollTo(0, 0)
    } finally {
      pending(false)
    }
  }
  async function retry(t) {
    pending(true)
    fail('')
    try {
      const data = await request('/tasks?id=' + t.task, { action: 'retry', position: t.position })
      await load(data.id)
    } catch (error) {
      fail(error.message)
      pending(false)
      window.scrollTo(0, 0)
    }
  }
  useEffect(() => {
    load()
  }, [])
  const leave = () => {
    if (page === 'sample' && !confirm('Rời trang soạn đề? Nội dung chưa tạo sẽ mất.')) return
    if (
      !task ||
      task.submitted ||
      !answers.some(Boolean) ||
      confirm('Bài đang làm chưa được lưu. Bạn muốn rời khỏi bài?')
    )
      load()
  }
  const done = !!task?.submitted
  const remaining = answers.filter((a) => !a.trim()).length
  const update = (i, text) => change(answers.map((a, j) => (i === j ? text : a)))
  return (
    <div className="pupil">
      <header>
        <button className="brand" onClick={leave}>
          <img width="36" alt="" src="/mark.svg" />
          Math<span>Bank</span>
        </button>
        <div className="row">
          <UserButton {...props} />
          <Icon title="Đăng xuất" icon={LogOut} onClick={props.logout} />
        </div>
      </header>
      <main className="stack">
        {error && (
          <p className="formerror" role="alert">
            {error}
          </p>
        )}
        {page === 'task' && task ? (
          <Task
            {...{ task, done, busy, remaining, answers, update, load, error, leave, topics, retry }}
          />
        ) : ['sample', 'shared', 'topic'].includes(page) ? (
          <>
            <div>
              <Btn icon={ArrowLeft} onClick={leave}>
                Bài tập của tôi
              </Btn>
            </div>
            {page === 'sample' ? (
              <PracticeBuilder user={props.user} start={load} />
            ) : (
              <StudentLibrary exercise={page === 'topic'} start={load} />
            )}
          </>
        ) : (
          <>
            <section className="hero studentHero">
              <div>
                <h1>Xin chào, {props.user.name}!</h1>
                <p>Chọn dạng toán để ôn tập hoặc tạo đề luyện theo mẫu của trường.</p>
                <div className="row">
                  <Btn kind="primary" icon={Target} disabled={busy} onClick={() => go('topic')}>
                    Luyện theo dạng
                  </Btn>
                  <Btn icon={LibraryBig} disabled={busy} onClick={() => go('shared')}>
                    Kho chung
                  </Btn>
                  <Btn icon={ScanText} disabled={busy} onClick={() => go('sample')}>
                    Ôn theo đề mẫu
                  </Btn>
                </div>
              </div>
              <img src="/geometry.svg" alt="" />
            </section>
            <div className="row">
              <div className="tabs">
                <button className={page === 'home' ? 'on' : ''} onClick={() => go('home')}>
                  <Files size={16} />
                  Bài tập
                </button>
                <button className={page === 'review' ? 'on' : ''} onClick={() => go('review')}>
                  <BookOpenCheck size={16} />
                  Ôn lỗi sai ({topics.length})
                </button>
              </div>
              <div className="push">
                <Icon title="Cập nhật" disabled={busy} icon={RefreshCcw} onClick={() => load()} />
              </div>
            </div>
            {page === 'home' ? (
              <Library {...{ list, load, busy }} />
            ) : (
              <ReviewTopics {...{ topics, retry, busy }} open={load} />
            )}
          </>
        )}
      </main>
    </div>
  )
}
function Task({ task, done, busy, remaining, answers, update, load, error, leave, topics, retry }) {
  return (
    <>
      <div className="row">
        <Btn icon={ArrowLeft} disabled={busy} onClick={leave}>
          Bài tập của tôi
        </Btn>
        <span className="push">{scopeName(task.scope)}</span>
      </div>
      <div className="notice">
        {done
          ? result(task) +
            ' · Nộp lúc ' +
            stamp(task.submitted) +
            '. Tự đối chiếu câu tự luận và trả lời ngắn.'
          : 'Chỉ nộp một lần. Hệ thống chấm trắc nghiệm và lưu câu trả lời khi bạn nộp bài. Đừng tải lại trang khi đang làm.'}
      </div>
      {done && <ReviewTopics detail topics={topics} retry={retry} busy={busy} />}
      <article className="sheet">
        <h1>{task.name}</h1>
        <p>
          {task.count} câu · Thời gian gợi ý {task.minutes} phút
        </p>
        {task.questions.map((q, i) => (
          <div className="exercise" key={i}>
            <b>Câu {i + 1}. </b>
            <QuestionBody q={q} />
            {!done ? (
              q.type === 'mc' ? (
                <div className="row">
                  {[...'ABCD'].map((letter) => (
                    <Btn
                      key={letter}
                      aria-pressed={answers[i] === letter}
                      kind={answers[i] === letter ? 'primary' : ''}
                      disabled={busy}
                      onClick={() => update(i, letter)}
                    >
                      {letter}
                    </Btn>
                  ))}
                </div>
              ) : (
                <textarea
                  aria-label={'Bài làm câu ' + (i + 1)}
                  rows={3}
                  maxLength={4000}
                  disabled={busy}
                  value={answers[i]}
                  onChange={(e) => update(i, e.target.value)}
                  placeholder="Nhập câu trả lời…"
                />
              )
            ) : (
              <div className="reviewAnswer">
                <div className="reviewMeta">
                  <span className={'scoreChip ' + q.mark}>{verdicts[q.mark]}</span> <b>{q.path}</b>
                </div>
                {q.type !== 'mc' && (
                  <div className="row selfRate">
                    <Btn
                      disabled={busy}
                      kind={q.mark === 'marked' ? 'primary' : ''}
                      onClick={() => load(task.id, { action: 'mark', position: i, wrong: true })}
                    >
                      Cần luyện thêm
                    </Btn>
                    <Btn
                      disabled={busy}
                      kind={q.mark === 'checked' ? 'primary' : ''}
                      onClick={() => load(task.id, { action: 'mark', position: i, wrong: false })}
                    >
                      Đã hiểu
                    </Btn>
                  </div>
                )}
                <p>Bài làm của bạn</p>
                <div>{answers[i] || 'Bỏ trống'}</div>
                <p>Đáp án</p>
                <Rich text={q.answer} />
                {q.solution && (
                  <>
                    <p>Lời giải</p>
                    <Rich text={q.solution} />
                  </>
                )}
              </div>
            )}
          </div>
        ))}
        {!done && (
          <div className="row end">
            <p>
              Đã trả lời {task.count - remaining}/{task.count} câu
            </p>
            <Btn
              disabled={busy}
              kind="primary"
              icon={Send}
              onClick={() => {
                if (
                  confirm(
                    (remaining ? 'Bạn còn ' + remaining + ' câu trống. ' : '') +
                      'Nộp bài ngay? Sau khi nộp bạn không thể sửa bài.',
                  )
                )
                  load(task.id, true)
              }}
            >
              Nộp bài
            </Btn>
          </div>
        )}
        {error && <p className="formerror">{error}</p>}
      </article>
    </>
  )
}

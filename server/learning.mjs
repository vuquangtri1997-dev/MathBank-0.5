import { sharedState } from '../src/sharing.js'
import { createHash, randomUUID } from 'node:crypto'
import { check, generate, key } from './core.mjs'
import { requireAccess } from './auth.mjs'
import { pathOf, makeSuggest } from '../src/suggest.js'

export function initLearning(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS practice(
    assignment TEXT PRIMARY KEY REFERENCES assignments(id), examBody TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS selfReview(
    assignment TEXT REFERENCES assignments(id), position INTEGER, wrong INTEGER NOT NULL,
    PRIMARY KEY (assignment,position));`)
}
const visible = ({ type, text, options }) => ({ type, text, options })
const answered = (q) => ({ ...visible(q), answer: q.answer, solution: q.solution })
const approved = (q) => q?.state === 'approved' && q.rights === true
const spec = (q) => ({ node: q.node, level: q.level, type: q.type })
const group = (q) => JSON.stringify([q.node, q.type, q.level])
const describe = (s, q) => ({
  ...spec(q),
  path: pathOf(s.nodes, q.node)
    .map((n) => n.name)
    .join(' › '),
})
const now = () => new Date().toISOString()

export function snapshot(state, id, privateExam = null) {
  const exam = privateExam || state.exams.find((e) => e.id === id)
  if (!exam || exam.invalid) return null
  const index = state.index || new Map(state.questions.map((q) => [q.id, q]))
  const questions = exam.ids.map((id) => index.get(id))
  if (!questions.every(approved)) return null
  // Preserve the v0.3 fingerprint format for assigned tests.
  const fields = [exam.owner, exam.name, exam.minutes, exam.ids, questions.map(answered)]
  if (privateExam) fields.push(questions.map((q) => [q.reviewed, q.node, q.level]))
  const fingerprint = createHash('sha256').update(JSON.stringify(fields)).digest('hex')
  return { exam, questions, fingerprint }
}

export function suggestions(state, data) {
  check(/^g(6|7|8|9|10|11|12)$/.test(data.grade))
  check(
    Array.isArray(data.items) &&
      data.items.length <= 150 &&
      data.items.every((t) => typeof t === 'string' && t.length <= 20000),
  )
  const suggest = makeSuggest(data.grade, state)
  return data.items.map((text) => {
    const { node, level } = suggest({ text })
    const types = new Set(
      state.questions
        .filter((q) => approved(q) && q.node === node && q.level === level)
        .map((q) => q.type),
    )
    return { node, level, ...(types.size === 1 && types.has('short') ? { short: true } : {}) }
  })
}
function recordPractice(db, state, user, data, eligible, kind) {
  const draft = { ...state, questions: eligible, exams: [], matrices: [] }
  generate(draft, { ...data, copies: 1 })
  const { id, name, minutes, ids } = draft.exams[0]
  const exam = { id, name, minutes, ids, owner: user.id, kind }
  const item = snapshot(state, id, exam)
  const taskId = randomUUID()
  db.exec('BEGIN IMMEDIATE')
  try {
    // For private work the student is both creator and recipient. Never add it to a teacher's library.
    db.prepare(
      'INSERT INTO assignments(id,scope,exam,fingerprint,teacher,student,assigned) VALUES(?,?,?,?,?,?,?)',
    ).run(taskId, state.scope, id, item.fingerprint, user.id, user.id, now())
    db.prepare('INSERT INTO practice VALUES(?,?)').run(taskId, JSON.stringify(exam))
    db.exec('COMMIT')
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
  return { id: taskId }
}
function submit(db, user, row, questions, answers) {
  check(!row.submitted, 'Bài đã nộp hoặc không hợp lệ.')
  check(
    Array.isArray(answers) &&
      answers.length === questions.length &&
      answers.every(
        (answer, i) =>
          typeof answer === 'string' &&
          answer.length <= 4000 &&
          (questions[i].type !== 'mc' || /^[A-D]?$/.test(answer)),
      ),
    'Hãy kiểm tra nội dung bài làm.',
  )
  const total = questions.filter((q) => q.type === 'mc').length
  const correct = questions.filter((q, i) => q.type === 'mc' && q.answer === answers[i]).length
  check(
    db
      .prepare(
        `UPDATE assignments SET submitted=?,answers=?,correct=?,total=?
        WHERE id=? AND student=? AND submitted IS NULL`,
      )
      .run(now(), JSON.stringify(answers), correct, total, row.id, user.id).changes === 1,
    'Bài đã nộp.',
  )
}
function mark(q, answer, flag) {
  if (q.type === 'mc') return answer === q.answer ? 'right' : answer ? 'wrong' : 'empty'
  if (flag !== undefined) return flag ? 'marked' : 'checked'
  return answer.trim() ? 'pending' : 'empty'
}
export function learn(db, query, user, url, body) {
  requireAccess(user.role === 'student')
  const isPractice = url.pathname === '/practice'
  const id = url.searchParams.get('id')
  const scope = url.searchParams.get('scope')
  if (isPractice) check(['demo', 'main'].includes(scope))
  const states = new Map()
  function load(scope) {
    if (!states.has(scope)) {
      const s = sharedState(JSON.parse(query.get(scope).body), user.role)
      s.index = new Map(s.questions.map((q) => [q.id, q]))
      states.set(scope, s)
    }
    return states.get(scope)
  }
  if (isPractice && body?.action === 'suggest')
    return { result: suggestions(load(scope), body.data) }
  if (isPractice) {
    const s = load(scope),
      pool = s.questions
    if (!body) {
      const counts = new Map()
      for (const q of [...new Map(pool.map((q) => [group(q) + key(q), q])).values()]) {
        const tag = group(q)
        if (!counts.has(tag)) counts.set(tag, { ...spec(q), count: 0 })
        counts.get(tag).count++
      }
      return {
        nodes: s.nodes.map(({ id, name, parent }) => ({ id, name, parent, desc: '' })),
        counts: Array.from(counts.values()),
      }
    }
    if (body.action === 'topic' || body.action === 'one') {
      const { data } = body
      const q =
        body.action === 'one'
          ? s.index.get(data.id)
          : pool.find((x) => x.node === data.node && x.type === data.type && x.level === data.level)
      requireAccess(q, 403, 'Dạng bài này chưa được chia sẻ hoặc đã ngừng sử dụng.')
      const count = body.action === 'one' ? 1 : data.count
      check(Number.isInteger(count) && count >= 1 && count <= 100, 'Chọn từ 1 đến 100 câu.')
      const label = pathOf(s.nodes, q.node).at(-1).name
      const settings = {
        name: 'Ôn tập · ' + label,
        minutes: Math.min(360, count * (q.type === 'mc' ? 2 : 5)),
        rows: [{ ...spec(q), count }],
      }
      return recordPractice(db, s, user, settings, body.action === 'one' ? [q] : pool, 'topic')
    }
    requireAccess(body.action === 'generate')
    const { rows, name, minutes } = body.data
    check(
      Array.isArray(rows) &&
        rows.length &&
        rows.length <= 150 &&
        rows.every((r) => r && typeof r.original === 'string' && r.original.length <= 20000) &&
        rows.some((r) => r.original.trim()),
      'Hãy chọn đề mẫu, kiểm tra các dòng và giữ ít nhất một câu gốc.',
    )
    return recordPractice(db, s, user, { name, minutes, rows }, pool, 'sample')
  }
  const list = db
    .prepare(
      `SELECT t.*,p.examBody FROM assignments t
    JOIN practice p ON p.assignment=t.id
    WHERE t.student=? AND t.teacher=t.student ORDER BY t.assigned DESC`,
    )
    .all(user.id)
  const valid = []
  const seen = { main: new Set(), demo: new Set() }
  for (const row of list) {
    const s = load(row.scope)
    const item = snapshot(s, row.exam, JSON.parse(row.examBody))
    if (!item || item.fingerprint !== row.fingerprint) continue
    for (const q of item.questions) {
      seen[row.scope].add(key(q))
    }
    valid.push({ row, s, ...item })
  }
  const selected = id && valid.find((item) => item.row.id === id)
  if (id || body)
    requireAccess(selected, 403, 'Không tìm thấy bài tự luyện hoặc quyền xem đã thay đổi.')
  if (body?.action === 'submit') {
    submit(db, user, selected.row, selected.questions, body.answers)
    return learn(db, query, user, url, null)
  }
  if (body?.action === 'mark') {
    const { position, wrong } = body
    check(
      selected.row.submitted &&
        Number.isInteger(position) &&
        selected.questions[position] &&
        selected.questions[position].type !== 'mc' &&
        typeof wrong === 'boolean',
    )
    db.prepare('INSERT OR REPLACE INTO selfReview VALUES(?,?,?)').run(id, position, Number(wrong))
    return learn(db, query, user, url, null)
  }
  if (body) requireAccess(body.action === 'retry')
  const reviews = new Map(
    db
      .prepare(
        `SELECT r.* FROM selfReview r JOIN assignments a ON a.id=r.assignment WHERE a.student=?`,
      )
      .all(user.id)
      .map((r) => [r.assignment + '-' + r.position, r.wrong]),
  )
  const pools = new Map()
  function fresh(s, q) {
    if (!pools.has(s.scope)) {
      const groups = new Map()
      for (const other of s.questions) {
        if (!approved(other) || seen[s.scope].has(key(other))) continue
        const tag = group(other)
        if (!groups.has(tag)) groups.set(tag, [])
        groups.get(tag).push(other)
      }
      pools.set(s.scope, groups)
    }
    const matches = pools.get(s.scope).get(group(q)) || []
    return [...new Map(matches.map((t) => [key(t), t])).values()]
  }
  const tasks = [],
    weak = new Map()
  for (const item of id ? [selected] : valid) {
    const { row, exam, questions, s } = item
    const task = {
      id: row.id,
      name: exam.name,
      scope: row.scope,
      kind: exam.kind,
      minutes: exam.minutes,
      count: questions.length,
      assigned: row.assigned,
      submitted: row.submitted,
      correct: row.correct,
      total: row.total,
    }
    if (id && !row.submitted) task.questions = questions.map(visible)
    if (row.submitted) {
      const answers = JSON.parse(row.answers)
      const marks = questions.map((q, i) => mark(q, answers[i], reviews.get(row.id + '-' + i)))
      if (id) {
        task.answers = answers
        task.questions = questions.map((q, i) => ({
          ...answered(q),
          ...describe(s, q),
          mark: marks[i],
        }))
      }
      for (const [i, q] of questions.entries()) {
        if (!['wrong', 'empty', 'marked'].includes(marks[i])) continue
        const tag = s.scope + group(q)
        if (!weak.has(tag))
          weak.set(tag, {
            ...describe(s, q),
            scope: s.scope,
            task: row.id,
            position: i,
            wrong: 0,
            empty: 0,
            marked: 0,
            remaining: fresh(s, q).length,
          })
        weak.get(tag)[marks[i]]++
        if (body && i === body.position) {
          const choices = fresh(s, q)
          check(choices.length, 'Kho chưa có câu mới cùng dạng, hình thức và mức độ.')
          const count = Math.min(choices.length, 3)
          const label = pathOf(s.nodes, q.node).at(-1).name
          return recordPractice(
            db,
            s,
            user,
            { name: 'Luyện thêm · ' + label, minutes: 5 * count, rows: [{ ...spec(q), count }] },
            choices,
            'retry',
          )
        }
      }
    }
    tasks.push(task)
  }
  check(!body, 'Chọn câu sai, bỏ trống hoặc câu đã đánh dấu cần luyện sau khi nộp.')
  const topics = Array.from(weak.values()).sort(
    (a, b) => b.wrong + b.empty + b.marked - (a.wrong + a.empty + a.marked),
  )
  return id ? { task: tasks[0], topics } : { tasks, topics }
}

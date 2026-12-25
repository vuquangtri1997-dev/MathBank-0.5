import { sharedState, usable } from '../src/sharing.js'
import { check, apply } from './core.mjs'
import { requireAccess } from './auth.mjs'

const canManage = (actor, item) =>
  item && (actor.role === 'admin' || (actor.role === 'teacher' && item.owner === actor.id))
const approved = (q) => q?.state === 'approved' && q.rights === true
const live = (exam, questions) =>
  !exam.invalid && exam.ids.every((id) => approved(questions.get(id)))
const questionIndex = (state) => new Map(state.questions.map((q) => [q.id, q]))
const studentQuestion = ({ type, text, options }) => ({ type, text, options })
const withKey = (q) => ({ ...studentQuestion(q), answer: q.answer, solution: q.solution })
export function teacherView(state, user) {
  requireAccess(user.role === 'teacher')
  state = sharedState(state, user.role)
  const questions = questionIndex(state)
  const used = new Set()
  const exams = state.exams
    .filter((e) => canManage(user, e))
    .map((e) => {
      const invalid = !live(e, questions)
      if (!invalid) for (const id of e.ids) used.add(id)
      return {
        id: e.id,
        name: e.name,
        minutes: e.minutes,
        rows: e.rows,
        created: e.created,
        invalid,
        ids: e.ids,
      }
    })
  return {
    version: state.version,
    scope: state.scope,
    nodes: state.nodes,
    exams,
    matrices: state.matrices.filter((m) => canManage(user, m)),
    questions: state.questions.filter(approved).map((q) => ({
      node: q.node,
      type: q.type,
      level: q.level,
      state: 'approved',
      rights: true,
      ...(used.has(q.id) ? { id: q.id, ...withKey(q) } : {}),
    })),
  }
}
export function changeBank(db, state, user, action, data) {
  if (user.role !== 'admin') {
    requireAccess(
      user.role === 'teacher' &&
        ['generate', 'matrix', 'editMatrix', 'swap', 'remove'].includes(action),
    )
  }
  if (action === 'remove' || action === 'swap') {
    const collection = action === 'swap' ? 'exams' : data.collection
    check(['matrices', 'exams'].includes(collection) && typeof data.id === 'string')
    requireAccess(
      canManage(
        user,
        state[collection].find((x) => x.id === data.id),
      ),
    )
    if (action === 'swap' && user.role === 'teacher') {
      const exam = state.exams.find((x) => x.id === data.id)
      const index = questionIndex(state)
      requireAccess(exam.ids.every((id) => usable(index.get(id), state.scope, user.role)))
    }
    if (collection === 'exams')
      check(
        !db.prepare('SELECT 1 FROM assignments WHERE scope=? AND exam=?').get(state.scope, data.id),
        'Đề cũ có bài làm lưu trữ. Hãy tạo đề mới.',
      )
  }
  if (action === 'editMatrix' || (['matrix', 'generate'].includes(action) && data.matrixId)) {
    const existing = state.matrices.find((m) => m.id === data.matrixId)
    requireAccess(canManage(user, existing))
  }
  if (['generate', 'matrix', 'editMatrix'].includes(action)) {
    check(
      Array.isArray(data.rows) &&
        data.rows.every(
          (r) =>
            r && (!r.original || (typeof r.original === 'string' && r.original.length <= 20000)),
        ),
    )
  }
  const prev = state.exams.length
  const next = apply(state, action, data, user.role)
  if (action === 'generate')
    for (const e of next.exams.slice(0, next.exams.length - prev)) e.owner = user.id
  if (action === 'matrix') next.matrices[0].owner = user.id
  return next
}

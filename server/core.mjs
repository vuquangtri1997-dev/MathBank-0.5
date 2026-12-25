import { audiences, usable } from '../src/sharing.js'
import { randomUUID, randomInt } from 'node:crypto'

const uid = () => randomUUID()
export function check(valid, message = 'Dữ liệu không hợp lệ.') {
  if (!valid) throw new Error(message)
}
const validText = (v, limit = 4000) => typeof v === 'string' && v.length <= limit
const required = (v, limit) => validText(v, limit) && !!v.trim()
export const key = (q) =>
  q.text
    .normalize('NFC')
    .replace(/[−–]/g, '-')
    .replace(/[\s$]/g, '')
    .replace(/([_^])\{(\d+)\}/g, '$1$2')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/gu, (c) => '^' + '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c))
    .replace(/[₀₁₂₃₄₅₆₇₈₉]/gu, (c) => '_' + '₀₁₂₃₄₅₆₇₈₉'.indexOf(c))
const find = (a, id) => a.find((t) => t.id === id)
const date = () => new Date().toISOString()
export function validate(s) {
  check(s.version === 1 && ['demo', 'main'].includes(s.scope), 'Tệp không đúng định dạng MathBank.')
  for (const a of [s.nodes, s.questions, s.exams, s.matrices]) {
    check(
      Array.isArray(a) &&
        new Set(a.map((t) => t.id)).size === a.length &&
        a.every((t) => required(t.id, 80)),
    )
  }
  const nodes = new Map(s.nodes.map((t) => [t.id, t]))
  for (let i = 6; i <= 12; i++) check(nodes.get('g' + i)?.parent === null)
  const names = new Set()
  for (const n of s.nodes) {
    check(required(n.name, 140) && validText(n.desc))
    const name = n.parent + '|' + n.name.trim().toLowerCase()
    check(!names.has(name), 'Tên thư mục cùng cấp đã tồn tại.')
    names.add(name)
    let p = n
    const seen = new Set()
    while (p.parent !== null) {
      check(!seen.has(p.id), 'Không thể chuyển thư mục vào chính nó hoặc thư mục con.')
      seen.add(p.id)
      p = nodes.get(p.parent)
      check(p, 'Không tìm thấy thư mục cha.')
    }
    check(/^g(6|7|8|9|10|11|12)$/.test(p.id))
  }
  function spec(q) {
    check(nodes.has(q.node), 'Hãy chọn thư mục kiến thức.')
    check(['essay', 'mc', 'short'].includes(q.type) && [0, 1, 2, 3].includes(q.level))
  }
  for (const q of s.questions) {
    spec(q)
    check(
      q.audience === undefined ||
        (Object.hasOwn(audiences, q.audience) && typeof q.audience === 'string'),
    )
    check(
      required(q.text, 20000) &&
        validText(q.answer) &&
        validText(q.solution, 20000) &&
        validText(q.source),
      'Kiểm tra đề bài, đáp án, nguồn hoặc lời giải.',
    )
    check(
      ['draft', 'approved', 'blocked', 'trash'].includes(q.state) && typeof q.rights === 'boolean',
    )
    check(
      Array.isArray(q.options) &&
        q.options.every((o) => validText(o)) &&
        q.options.length === (q.type === 'mc' ? 4 : 0),
    )
    if (q.state === 'approved') {
      check(q.rights && required(q.answer), 'Cần đáp án và xác nhận quyền sử dụng trước khi duyệt.')
      if (q.type === 'mc')
        check(
          /^[ABCD]$/.test(q.answer) &&
            q.options.every((o) => o.trim()) &&
            new Set(q.options.map((o) => o.trim())).size === 4,
          'Câu trắc nghiệm cần 4 lựa chọn khác nhau và một đáp án A, B, C hoặc D.',
        )
    }
  }
  for (const m of [...s.exams, ...s.matrices]) {
    check(
      required(m.name, 160) && Number.isInteger(m.minutes) && m.minutes >= 1 && m.minutes <= 360,
    )
    if (m.excluded !== undefined)
      check(Array.isArray(m.excluded) && m.excluded.every((x) => typeof x === 'string'))
    check(Array.isArray(m.rows) && m.rows.length > 0 && m.rows.length <= 150)
    for (const r of m.rows) {
      spec(r)
      check(
        Number.isInteger(r.count) &&
          r.count > 0 &&
          r.count <= 100 &&
          validText(r.original || '', 20000),
      )
    }
    check(m.rows.reduce((t, r) => t + r.count, 0) <= 150, 'Mỗi đề tối đa 150 câu.')
  }
  for (const e of s.exams) {
    check(
      Array.isArray(e.ids) &&
        e.ids.length === e.rows.reduce((t, r) => t + r.count, 0) &&
        new Set(e.ids).size === e.ids.length,
    )
    check(e.ids.every((id) => find(s.questions, id)) && validText(e.created, 80))
  }
  return s
}

function template(s, data) {
  const { name, minutes, rows } = data
  const t = {
    id: uid(),
    name,
    minutes,
    rows: rows.map(({ node, level, type, count }) => ({ node, level, type, count })),
  }
  validate({ ...s, matrices: [t] })
  return t
}
function pool(s, row, excluded, originals, role) {
  return s.questions.filter(
    (q) =>
      usable(q, s.scope, role) &&
      q.node === row.node &&
      q.type === row.type &&
      q.level === row.level &&
      !excluded.has(key(q)) &&
      !originals.has(key(q)),
  )
}
export function generate(s, data, role = 'admin') {
  const t = template(s, data),
    used = new Set(),
    originals = new Set([
      ...(find(s.matrices, data.matrixId)?.excluded || []),
      ...data.rows.filter((r) => r.original).map((r) => key({ text: r.original })),
    ])
  const copies = Number(data.copies ?? 1)
  check(Number.isInteger(copies) && copies >= 1 && copies <= 10)
  const batch = [],
    group = uid()
  for (let k = 1; k <= copies; k++) {
    const ids = []
    for (const [j, row] of t.rows.entries()) {
      for (let i = 0; i < row.count; i++) {
        const options = pool(s, row, used, originals, role)
        check(
          options.length,
          `Thiếu câu phù hợp ở dòng ${j + 1} (${find(s.nodes, row.node).name}), đề ${k}. Giảm số lượng hoặc bổ sung câu đã duyệt. Chưa tạo đề nào.`,
        )
        const q = options[randomInt(options.length)]
        used.add(key(q))
        ids.push(q.id)
      }
    }
    batch.push({
      ...t,
      id: uid(),
      group,
      ids,
      name: copies === 1 ? t.name : `${t.name} · ${k}`,
      created: date(),
      excluded: [...originals],
    })
  }
  s.exams.unshift(...batch)
}
function invalidate(s, ids) {
  // Đề cũ không được vô tình dùng nội dung mới sau khi duyệt lại.
  for (const e of s.exams) if (e.ids.some((id) => ids.includes(id))) e.invalid = true
}
export function apply(s, action, d, role = 'admin') {
  switch (action) {
    case 'node': {
      const { name, desc, parent } = d
      if (d.id) {
        const n = find(s.nodes, d.id)
        check(n?.parent && parent, 'Giữ nguyên các thư mục lớp.')
        if (parent !== n.parent) {
          const root = (id) => {
            const t = find(s.nodes, id)
            return t.parent === null ? t.id : root(t.parent)
          }
          check(
            root(parent) === root(n.id),
            'Chỉ di chuyển trong cùng khối để tránh làm sai đề cũ.',
          )
        }
        Object.assign(n, { name, desc, parent })
      } else s.nodes.push({ id: uid(), name, desc, parent })
      break
    }
    case 'removeNode': {
      const n = find(s.nodes, d.id)
      check(
        n?.parent &&
          !s.nodes.some((t) => t.parent === n.id) &&
          !s.questions.some((q) => q.node === n.id) &&
          ![...s.matrices, ...s.exams].some((m) => m.rows.some((r) => r.node === n.id)),
        'Chỉ có thể xóa thư mục trống chưa dùng trong ma trận, đề hoặc thùng rác.',
      )
      s.nodes = s.nodes.filter((t) => t !== n)
      break
    }
    case 'save':
    case 'import': {
      const list = action === 'import' ? d.list : [d]
      check(list.length > 0 && list.length <= 20000, 'Nhập từ 1 đến 20.000 câu mỗi phần.')
      const signature = (q) => JSON.stringify([key(q), q.options, q.answer])
      const prev = new Set(s.questions.filter((q) => q.state !== 'trash').map(signature))
      const added = []
      for (const q of list) {
        const { node, type, level, text, options, source, answer, solution } = q
        const old = action === 'save' && q.id ? find(s.questions, q.id) : null
        if (action === 'import' && prev.has(signature(q))) continue
        prev.add(signature(q))
        if (old) {
          invalidate(s, [old.id])
          s.questions.splice(s.questions.indexOf(old), 1)
        }
        const id = old?.id || 'Q' + uid().replaceAll('-', '').slice(0, 16).toUpperCase()
        added.push({
          id,
          node,
          type,
          level,
          text,
          options,
          source,
          answer,
          solution,
          state: 'draft',
          rights: false,
          audience: 'private',
        })
      }
      check(added.length, 'Các câu đã có trong kho. Không nhập bản trùng.')
      s.questions = added.reverse().concat(s.questions)
      break
    }
    case 'share': {
      check(typeof d.audience === 'string' && Object.hasOwn(audiences, d.audience))
      check(Array.isArray(d.ids) && d.ids.length, 'Chọn ít nhất một câu đã duyệt.')
      const index = new Map(s.questions.map((q) => [q.id, q]))
      for (const id of d.ids) {
        const q = index.get(id)
        check(
          usable(q, s.scope, 'admin'),
          'Chỉ chia sẻ được câu đã kiểm duyệt và có quyền sử dụng.',
        )
        q.audience = d.audience
      }
      break
    }
    case 'status': {
      const q = find(s.questions, d.id)
      check(q, 'Không tìm thấy câu hỏi.')
      if (d.state === 'approved') {
        check(
          q.state === 'draft' && d.reviewed === true && d.rights === true,
          'Cần kiểm tra nội dung và xác nhận quyền sử dụng.',
        )
        q.audience = d.audience ?? 'private'
        q.rights = true
        q.reviewed = date()
      } else {
        check(['trash', 'draft', 'blocked'].includes(d.state))
        invalidate(s, [q.id])
        q.rights = false
        q.audience = 'private'
      }
      q.state = d.state
      break
    }
    case 'matrix': {
      const m = template(s, d)
      m.excluded = [
        ...(find(s.matrices, d.matrixId)?.excluded || []),
        ...d.rows.filter((r) => r.original).map((r) => key({ text: r.original })),
      ]
      s.matrices.unshift(m)
      break
    }
    case 'editMatrix': {
      const old = find(s.matrices, d.matrixId)
      check(old, 'Không tìm thấy ma trận.')
      const m = template(s, d)
      Object.assign(old, { name: m.name, minutes: m.minutes, rows: m.rows })
      break
    }
    case 'generate':
      generate(s, d, role)
      break
    case 'swap': {
      const e = find(s.exams, d.id)
      check(e && !e.invalid && e.ids[d.index])
      const old = find(s.questions, e.ids[d.index])
      const taken = s.exams
        .filter((x) => x === e || (e.group && e.group === x.group))
        .flatMap((x) => x.ids)
      const choices = pool(
        s,
        old,
        new Set(taken.map((id) => key(find(s.questions, id)))),
        new Set(e.excluded || []),
        role,
      )
      check(choices.length, 'Đã dùng hết câu phù hợp. Không có câu khác để đổi.')
      e.ids[d.index] = choices[randomInt(choices.length)].id
      break
    }
    case 'remove': {
      check(['exams', 'matrices'].includes(d.collection))
      s[d.collection] = s[d.collection].filter((e) => e.id !== d.id)
      break
    }
    case 'restore': {
      check(d.scope === s.scope, 'Chọn đúng kho đã tạo bản sao lưu trước khi khôi phục.')
      validate(d)
      for (const e of d.exams) {
        if (e.ids.some((id) => find(d.questions, id)?.state !== 'approved')) e.invalid = true
        check(
          !e.excluded ||
            (Array.isArray(e.excluded) && e.excluded.every((x) => typeof x === 'string')),
        )
      }
      return d
    }
    default:
      check(false)
  }
  return validate(s)
}

import test from 'node:test'
import assert from 'node:assert/strict'
import { initial } from '../server/seed.mjs'
import { apply, validate } from '../server/core.mjs'
import { classify } from '../server/model.mjs'
import { pdfLines } from '../src/pdf-lines.js'

function matrix(q, count = 1, copies = 1) {
  return {
    name: 'Kiểm tra',
    minutes: 45,
    rows: [{ node: q.node, type: q.type, level: q.level, count }],
    copies,
  }
}
const approved = (s) => s.questions.filter((q) => q.state === 'approved')
const review = (id) => ({ id, state: 'approved', reviewed: true, rights: true })
test('Mẫu và dữ liệu chính tách biệt', () => {
  assert.equal(validate(initial(false)).questions.length, 0)
  assert.equal(approved(validate(initial(true))).length, 112)
  assert.throws(() => apply(initial(false), 'restore', initial(true)), /đúng kho/)
})
test('Nhập hàng loạt luôn là bản chờ duyệt, loại bản trùng và không tự tạo câu khi thiếu', () => {
  const s = initial(false),
    q = initial(true).questions[0]
  apply(s, 'import', { list: [q, q] })
  assert.equal(s.questions.length, 1)
  const { id } = s.questions[0]
  assert.equal(s.questions[0].state, 'draft')
  assert.equal(s.questions[0].rights, false)
  assert.throws(() => apply(s, 'generate', matrix(q)), /Thiếu câu/)
  assert.throws(() => apply(s, 'status', { ...review(id), rights: false }), /quyền sử dụng/)
  apply(s, 'status', review(id))
  apply(s, 'generate', matrix(q))
  assert.deepEqual(s.exams[0].ids, [id])
})
test('Mọi thay đổi nội dung cần duyệt lại và ngừng đề cũ', () => {
  const s = initial(true),
    q = approved(s)[0]
  apply(s, 'generate', matrix(q))
  const old = s.questions.find((x) => x.id === s.exams[0].ids[0])
  apply(s, 'save', { ...old, text: 'Câu đã sửa' })
  assert.equal(s.questions[0].state, 'draft')
  assert.equal(s.exams[0].invalid, true)
  assert.throws(() => apply(s, 'swap', { id: s.exams[0].id, index: 0 }))
})
test('Không duyệt nếu thiếu đáp án, quyền sử dụng hoặc phương án hợp lệ', () => {
  for (const changes of [{ answer: '' }, { answer: 'E' }, { options: ['1', '1', '3', '4'] }]) {
    const s = initial(false)
    apply(s, 'save', { ...initial(true).questions.find((x) => x.type === 'mc'), ...changes })
    assert.throws(() => apply(s, 'status', review(s.questions[0].id)))
  }
})
test('Lấy đúng dạng, mức độ, hình thức và loại câu trùng đề gốc', () => {
  const s = initial(true),
    q = s.questions[0],
    d = matrix(q, 8)
  d.rows[0].original = q.text
  apply(s, 'generate', d)
  const rows = s.exams[0].ids.map((id) => s.questions.find((x) => x.id === id))
  assert.ok(
    rows.every(
      (x) =>
        x.node === q.node &&
        x.level === q.level &&
        x.type === q.type &&
        x.state === 'approved' &&
        x.rights &&
        x.id !== q.id,
    ),
  )
  assert.throws(() => apply(s, 'swap', { id: s.exams[0].id, index: 0 }), /hết câu/)
})
test('Cả đợt tạo và đổi câu không trùng lặp, kể cả khác mã đề', () => {
  const s = initial(true)
  apply(s, 'generate', matrix(s.questions[0], 2, 4))
  apply(s, 'swap', { id: s.exams[0].id, index: 0 })
  assert.equal(new Set(s.exams.flatMap((e) => e.ids)).size, 8)
  assert.throws(() => apply(s, 'generate', matrix(s.questions[0], 5, 2)), /Thiếu câu/)
  assert.equal(s.exams.length, 4)
})
test('Không cho phép thư mục cha trỏ vào thư mục con', () => {
  const s = initial(true),
    parent = s.nodes.find((n) => n.parent === 'g9')
  const child = s.nodes.find((n) => n.parent === parent.id)
  assert.throws(() => apply(s, 'node', { ...parent, parent: child.id }), /thư mục con/)
})
test('Số mũ tách ở cuối luồng PDF được ghép về dòng gốc', () => {
  const word = (str, x, y, height = 13) => ({
    str,
    transform: [1, 0, 0, 1, x, y],
    width: 8,
    height,
  })
  assert.equal(
    pdfLines([word('x', 10, 50), word('+1', 30, 50), word('y', 10, 30), word('2', 18, 54, 9)]),
    'x² +1\ny',
  )
})
test('Mô hình chỉ gắn nhãn, bỏ nội dung thừa và mã ngoài cây lớp đã chọn', async (t) => {
  const response = {
    output: [
      {
        content: [
          {
            type: 'output_text',
            text: JSON.stringify({
              labels: [{ topic: 3000, level: 1, text: 'Nội dung ngoài kho' }],
            }),
          },
        ],
      },
    ],
  }
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => response }))
  const res = await classify(initial(false).nodes, { grade: 'g9', items: ['Câu thử'] })
  assert.deepEqual(res, [{ node: 'g9', level: 1 }])
})

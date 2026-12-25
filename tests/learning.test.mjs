import test from 'node:test'
import assert from 'node:assert/strict'
import { initial } from '../server/seed.mjs'
import { apply } from '../server/core.mjs'
import { parseQuestions } from '../src/parse.js'
import { suggestions } from '../server/learning.mjs'

test('Đọc đáp án dính chữ sau OCR, giữ nguyên biểu thức và không đoán khi thiếu phương án', () => {
  const [a, b, c] = parseQuestions(
    'Cau 1. Cho x² + 1. Tìm x.\nCâu 2: Tính diện tích?\nA1 B.2 C.3 D.4\nBài 3) Kiểm tra A. 1 B. 2 C. 3',
  )
  assert.equal(a.type, 'essay')
  assert.match(a.text, /x²/)
  assert.equal(b.type, 'mc')
  assert.deepEqual(b.options, ['1', '2', '3', '4'])
  assert.equal(c.type, 'essay')
  assert.equal(parseQuestions('1. Số một\n2) Số hai').length, 2)
})
test('Ma trận khi lưu lại và sao chép vẫn loại trừ câu đề mẫu đã duyệt', () => {
  const s = initial(true)
  const q = s.questions[0]
  const count = s.questions.filter((x) => x.node === q.node && x.state === 'approved').length
  const draft = {
    name: 'Mẫu',
    minutes: 30,
    rows: [{ node: q.node, type: q.type, level: q.level, count, original: q.text }],
  }
  apply(s, 'matrix', draft)
  const first = s.matrices[0]
  apply(s, 'editMatrix', { ...first, matrixId: first.id })
  apply(s, 'matrix', { ...first, matrixId: first.id })
  const m = s.matrices[0]
  assert.throws(() => apply(s, 'generate', { ...m, matrixId: m.id }), /Thiếu câu/)
  m.rows[0].count--
  apply(s, 'generate', { ...m, matrixId: m.id })
  assert.ok(!s.exams[0].ids.includes(q.id))
})
test('Gợi ý đúng hai dạng từ mẫu, không trả nội dung hay lời giải', () => {
  const s = initial(true)
  const labels = suggestions(s, {
    grade: 'g9',
    items: [
      'Cho phương trình x2 - 5x + 4 = 0 có hai nghiệm. Không giải phương trình, tính tổng bình phương hai nghiệm.',
      'Tích hai nghiệm của phương trình x2 - 4x + 4 = 0 bằng bao nhiêu?',
    ],
  })
  assert.deepEqual(
    labels.map((l) => s.nodes.find((n) => n.id === l.node).name),
    ['Tổng bình phương hai nghiệm', 'Tích hai nghiệm'],
  )
  assert.ok(labels.every((l) => !l.answer && !l.solution && !l.text))
})

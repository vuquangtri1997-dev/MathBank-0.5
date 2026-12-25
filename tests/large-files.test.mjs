import test from 'node:test'
import assert from 'node:assert/strict'
import { sections, checkFile, MAX_BYTES } from '../src/parts.js'
import { initial } from '../server/seed.mjs'
import { apply } from '../server/core.mjs'

test('Chấp nhận đúng 2 GB và chặn khi vượt một byte, tài liệu và ảnh', () => {
  for (const ext of ['pdf', 'docx', 'txt']) {
    const name = 'FILE.' + ext.toUpperCase()
    assert.equal(checkFile({ name, size: 2_000_000_000 }), ext)
    assert.throws(() => checkFile({ name, size: MAX_BYTES + 1 }), /vượt/)
  }
  assert.throws(() => checkFile({ size: 0, name: 'empty.txt' }), /trống/)
  for (const ext of ['jpg', 'jpeg', 'png', 'webp'])
    assert.equal(checkFile({ size: 45, name: 'anh.' + ext }), ext)
  assert.throws(() => checkFile({ size: 45, name: 'test.exe' }), /DOCX/i)
})
test('Giữ lời giải và các ý nhỏ cùng câu khi tách thành nhiều phần', async () => {
  const input = sections(2)
  for (const t of ['Câu 1. Đề bài', 'a) x', 'b) y', 'Bài 2: Hình học', 'Lời giải: 123', 'Câu 3) z'])
    input.line(t)
  const parts = input.done()
  assert.deepEqual(
    parts.map((t) => t.count),
    [2, 1],
  )
  assert.match(await parts[0].text.text(), /b\) y[\s\S]*Lời giải: 123$/)
  assert.equal(await parts[1].text.text(), 'Câu 3) z')
})
test('Tách theo dung lượng văn bản giữ nguyên ranh giới câu', async () => {
  const input = sections(150, 32)
  input.line('Câu 1. Giải x+1=0')
  input.line('Câu 2. Giải x+2=0')
  const parts = input.done()
  assert.equal(parts.length, 2)
  assert.equal(await parts[1].text.text(), 'Câu 2. Giải x+2=0')
})
test('Nhập hàng loạt vượt 500 câu, không tự duyệt hoặc mất câu ở ranh giới phần', () => {
  const s = initial(false),
    q = initial(true).questions[0]
  const group = sections()
  const list = Array.from({ length: 20001 }, (_, i) => ({
    ...q,
    text: 'Câu ' + (i + 1) + '. Tính ' + i + ' + 1.',
  }))
  for (const q of list) group.line(q.text)
  assert.deepEqual(
    group.done().map((p) => p.count),
    [20000, 1],
  )
  assert.throws(() => apply(s, 'import', { list }), /20.000/)
  apply(s, 'import', { list: list.slice(0, 20000) })
  apply(s, 'import', { list: list.slice(19999) })
  assert.equal(s.questions.length, 20001)
  assert.ok(s.questions.every((q) => q.state === 'draft' && !q.rights))
})

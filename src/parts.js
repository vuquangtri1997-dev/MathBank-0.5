// The browser keeps completed sections as immutable blobs. Only the current
// section is materialized for editing. A section always starts between questions.
export const MAX_BYTES = 2_000_000_000
export const MAX_QUESTIONS = 20_000
const MAX_TEXT = 16 * 1024 * 1024
const heading = /^\s*(?:Câu|Bài|Cau|Bai)\s*\d+\s*[.:)]/iu
export function sections(limit = MAX_QUESTIONS, maxText = MAX_TEXT) {
  const result = []
  let group = [],
    size = 0,
    count = 0,
    current = [],
    length = 0,
    question = false
  function flush() {
    if (!group.length) return
    result.push({ text: new Blob([group.join('\n')], { type: 'text/plain;charset=utf-8' }), count })
    group = []
    size = 0
    count = 0
  }
  function finishQuestion() {
    if (!current.length) return
    if (size + length > maxText || count >= limit) flush()
    group.push(current.join('\n'))
    size += length
    if (question) count++
    current = []
    length = 0
  }
  function line(t) {
    const text = t.trim()
    if (!text) return
    if (heading.test(text)) {
      finishQuestion()
      question = true
    }
    if (length + text.length + 1 > maxText) {
      if (question || text.length + 1 > maxText)
        throw Error(
          'Một câu hoặc dòng quá dài. Hãy xuống dòng và đánh số từng bài theo mẫu “Câu 1.”.',
        )
      finishQuestion()
    }
    current.push(text)
    length += text.length + 1
  }
  return {
    line,
    done() {
      finishQuestion()
      flush()
      if (!result.length)
        throw Error('Không đọc được chữ. Hãy chọn ảnh rõ hơn hoặc dán văn bản để tiếp tục.')
      return result
    },
  }
}
export function checkFile(file) {
  if (!file?.size) throw Error('Tệp trống. Hãy chọn một tài liệu có nội dung.')
  if (file.size > MAX_BYTES)
    throw Error('Tệp vượt 2 GB (2.000.000.000 byte). Hãy chia nhỏ tài liệu.')
  const ext = file.name.split('.').pop().toLowerCase()
  if (!['pdf', 'txt', 'docx', 'jpg', 'jpeg', 'webp', 'png'].includes(ext))
    throw Error('Chọn Word .docx, PDF, TXT, ảnh JPG, PNG hoặc WebP.')
  return ext
}

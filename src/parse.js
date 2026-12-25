export function parseQuestions(raw) {
  const s = raw.normalize('NFC').replaceAll('\r', '').trim()
  if (!s) return []
  const head = /(?:^|\n)[^\S\n]*(?:Câu|Cau|Bài|Bai)[^\S\n]*\d+[^\S\n]*[.:)][^\S\n]*/giu
  const numbered = /^[ \t]*\d{1,3}[.)][ \t]+/gm
  const pieces = head.test(s)
    ? s.split(head).slice(1)
    : s.match(numbered)?.length >= 2
      ? s.split(numbered).slice(1)
      : [s]
  return pieces
    .filter((t) => t.trim())
    .map((part) => {
      const [problem, ...notes] = part.split(
        /(?:^|\n)[^\S\n]*(?:lời giải|hướng dẫn giải)[^\S\n]*[:.]?[^\S\n]*/iu,
      )
      const [body, key = ''] = problem.split(/(?:^|\n)[^\S\n]*đáp án\s*[:.]\s*/iu)
      // OCR may merge a letter and a number or drop a period. Require all four labels in order.
      const labels = []
      for (const match of body.matchAll(/(?:^|\s)([ABCD])(?:[.):][ \t]*|(?=\d))/gu)) {
        if (match[1] === 'ABCD'[labels.length]) labels.push(match)
        if (labels.length === 4) break
      }
      const opts = [
        body.slice(0, labels[0]?.index),
        ...labels.map((m, i) => body.slice(m.index + m[0].length, labels[i + 1]?.index)),
      ]
      const mc = labels.length === 4 && opts.every((t) => t.trim())
      return {
        text: (mc ? opts[0] : body).trim(),
        type: mc ? 'mc' : /trả lời ngắn/iu.test(body) ? 'short' : 'essay',
        answer: mc ? key.trim().toUpperCase() : key.trim(),
        solution: notes.join('\n').trim(),
        options: mc ? opts.slice(1).map((x) => x.trim()) : [],
      }
    })
}

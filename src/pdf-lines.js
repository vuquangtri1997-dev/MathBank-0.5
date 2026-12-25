// Một số PDF ghi hết chữ trước, sau đó mới ghi các ký hiệu toán.
// Gom theo tọa độ dòng rồi xử lý chỉ số đơn giản gần đường cơ sở.
export function pdfLines(items) {
  const words = items
    .filter((t) => t.str?.trim())
    .map((t) => ({
      txt: t.str.trim(),
      x: t.transform[4],
      y: t.transform[5],
      w: t.width,
      h: t.height || 10,
    }))
  const lines = []
  for (const word of words.sort((a, b) => b.h - a.h)) {
    let line = lines.find((l) => Math.abs(l.y - word.y) < Math.max(1.7, l.h * 0.42))
    if (!line) {
      line = { y: word.y, h: word.h, words: [] }
      lines.push(line)
    }
    line.words.push(word)
  }
  return lines
    .sort((a, b) => b.y - a.y)
    .map((line) => {
      let result = '',
        right = 0
      for (const word of line.words.sort((a, b) => a.x - b.x || a.y - b.y)) {
        const gap = word.x - right
        let token = word.txt
        if (
          word.h < line.h * 0.84 &&
          result &&
          gap < line.h * 0.24 &&
          Math.abs(word.y - line.y) > line.h * 0.14 &&
          /^\d+$/.test(token)
        ) {
          const symbols = word.y > line.y ? '⁰¹²³⁴⁵⁶⁷⁸⁹' : '₀₁₂₃₄₅₆₇₈₉'
          token = [...token].map((c) => symbols[Number(c)]).join('')
        } else if (result && gap > word.h * 0.11) result += ' '
        result += token
        right = Math.max(right, word.x + word.w)
      }
      return result
    })
    .join('\n')
}

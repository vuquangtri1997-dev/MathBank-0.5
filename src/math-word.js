import katex from 'katex'

export const xml = (s) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F]/g, '')

// Chuyển một tập con MathML sang công thức có thể sửa trong Word.
// Trả null khi gặp cấu trúc chưa hỗ trợ để giữ nguyên LaTeX.
export function equation(part) {
  if (typeof DOMParser === 'undefined') return null
  try {
    const math = katex.renderToString(part.slice(1, -1), {
      output: 'mathml',
      trust: false,
      maxExpand: 200,
      maxSize: 8,
      strict: 'ignore',
    })
    const doc = new DOMParser().parseFromString(math, 'text/html')
    function convert(n) {
      const tag = n.localName
      const items = [...n.children]
      const arg = (k, i) => `<m:${k}>${convert(items[i])}</m:${k}>`
      switch (tag) {
        case 'mi':
        case 'mn':
        case 'mo':
        case 'mtext':
          return '<m:r><m:t xml:space="preserve">' + xml(n.textContent) + '</m:t></m:r>'
        case 'math':
        case 'mrow':
        case 'mstyle':
          return items.map(convert).join('')
        case 'semantics':
          return convert(items[0])
        case 'mspace':
          return '<m:r><m:t xml:space="preserve"> </m:t></m:r>'
        case 'msub':
          return '<m:sSub>' + arg('e', 0) + arg('sub', 1) + '</m:sSub>'
        case 'msup':
          return '<m:sSup>' + arg('e', 0) + arg('sup', 1) + '</m:sSup>'
        case 'msubsup':
          return '<m:sSubSup>' + arg('e', 0) + arg('sub', 1) + arg('sup', 2) + '</m:sSubSup>'
        case 'msqrt':
          return (
            '<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>' +
            items.map(convert).join('') +
            '</m:e></m:rad>'
          )
        case 'mroot':
          return '<m:rad>' + arg('deg', 1) + arg('e', 0) + '</m:rad>'
        case 'mfrac':
          return '<m:f>' + arg('num', 0) + arg('den', 1) + '</m:f>'
        default:
          throw Error('Chưa hỗ trợ cấu trúc công thức này.')
      }
    }
    const result = convert(doc.querySelector('math'))
    return result ? '<m:oMath>' + result + '</m:oMath>' : null
  } catch {
    return null
  }
}

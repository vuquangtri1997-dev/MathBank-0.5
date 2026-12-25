import { equation, xml } from './math-word.js'
import { zipSync, strToU8 } from 'fflate'

export {parseQuestions} from './parse.js'
export { pathOf, makeSuggest } from './suggest.js'
export function download(blob, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
export function wordExam(exam, questions, showKeys) {
  const lines = []
  function paragraph(text, bold = false, center = false) {
    for (const line of text.split('\n')) {
      const runs = line
        .split(/(\$[^$\n]+\$)/g)
        .map((token, index) => {
          const math = index % 2 === 1 ? equation(token) : null
          return (
            math ||
            `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/>${bold ? '<w:b/>' : ''}<w:sz w:val="26"/></w:rPr><w:t xml:space="preserve">${xml(token)}</w:t></w:r>`
          )
        })
        .join('')
      lines.push(`<w:p><w:pPr>${center ? '<w:jc w:val="center"/>' : ''}</w:pPr>${runs}</w:p>`)
    }
  }
  paragraph(exam.name, true, true)
  paragraph('Thời gian làm bài ' + exam.minutes + ' phút', false, true)
  paragraph(
    'Họ và tên ..........................................................  Lớp .............',
  )
  questions.forEach((q, i) => {
    paragraph('Câu ' + (i + 1) + '. ' + q.text, true)
    q.options.forEach((o, j) => paragraph('ABCD'[j] + '. ' + o))
  })
  if (showKeys) {
    lines.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>')
    paragraph('ĐÁP ÁN VÀ LỜI GIẢI', true, true)
    questions.forEach((q, i) => {
      paragraph('Câu ' + (i + 1) + '. ' + q.answer, true)
      paragraph(q.solution)
    })
  }
  const files = {
    '[Content_Types].xml':
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels':
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml':
      '<w:document xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
      lines.join('') +
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr></w:body></w:document>',
  }
  return new Blob(
    [zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])))],
    { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
  )
}

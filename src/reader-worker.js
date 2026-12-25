import { ZipReader, BlobReader } from '@zip.js/zip.js/index-native.js'
import { SaxesParser } from 'saxes'
import { sections, MAX_BYTES } from './parts.js'

// Keep only one XML element stack and partial equation at a time.
// Pictures and other archive entries are never inflated.
function wordParser(output) {
  const parser = new SaxesParser()
  const stack = []
  parser.on('doctype', () => {
    throw Error('Tài liệu có khai báo XML không hỗ trợ.')
  })
  parser.on('opentag', (tag) => {
    if (stack.length > 300) throw Error('Cấu trúc Word lồng quá sâu.')
    stack.push({ name: tag.name.split(':').at(-1), text: '', args: {} })
  })
  const text = (t) => {
    if (stack.at(-1)?.name === 't') stack.at(-1).text += t
  }
  parser.on('text', text)
  parser.on('cdata', text)
  parser.on('closetag', () => {
    const { name, text, args } = stack.pop()
    let value = text
    const parent = stack.at(-1)
    switch (name) {
      case 'p':
        if (!stack.some((t) => t.name === 'drawing' || t.name === 'object' || t.name === 'pict'))
          text.split(/\r?\n/).forEach(output.line)
        return
      case 'tab':
        value = ' '
        break
      case 'br':
      case 'cr':
        value = '\n'
        break
      case 'oMath':
        value = '$' + text + '$'
        break
      case 'f':
        value = '\\frac{' + (args.num || '') + '}{' + (args.den || '') + '}'
        break
      case 'sSup':
        value = (args.e || '') + '^{' + (args.sup || '') + '}'
        break
      case 'sSub':
        value = (args.e || '') + '_{' + (args.sub || '') + '}'
        break
      case 'sSubSup':
        value = (args.e || '') + '_{' + (args.sub || '') + '}^{' + (args.sup || '') + '}'
        break
      case 'rad':
        value = '\\sqrt' + (args.deg ? '[' + args.deg + ']' : '') + '{' + (args.e || '') + '}'
        break
      case 'd':
        value = '(' + text + ')'
        break
      case 'drawing':
      case 'object':
      case 'pict':
        value = ' [Hình hoặc đối tượng cần kiểm tra] '
        break
    }
    if (parent) {
      if (['num', 'den', 'sup', 'sub', 'e', 'deg'].includes(name)) parent.args[name] = value
      parent.text += value
    }
  })
  return parser
}
async function docx(file, output, progress) {
  const zip = new ZipReader(new BlobReader(file), {
    useWebWorkers: false,
    useCompressionStream: true,
  })
  try {
    const entry = (await zip.getEntries()).find((t) => t.filename === 'word/document.xml')
    if (!entry || entry.encrypted)
      throw Error('Không tìm thấy phần văn bản Word. Hãy lưu bản DOCX không đặt mật khẩu.')
    if (entry.uncompressedSize > MAX_BYTES)
      throw Error('Phần XML sau giải nén vượt 2 GB. Hãy tách tài liệu Word.')
    const parser = wordParser(output),
      decoder = new TextDecoder('utf-8', { fatal: true })
    let position = 0
    await entry.getData(
      new WritableStream({
        write(chunk) {
          position += chunk.byteLength
          if (position > entry.uncompressedSize) throw Error('Kích thước DOCX không hợp lệ.')
          parser.write(decoder.decode(chunk, { stream: true }))
          progress(position, entry.uncompressedSize)
        },
      }),
      { checkSignature: true },
    )
    parser.write(decoder.decode()).close()
  } finally {
    await zip.close()
  }
}
async function txt(file, output, progress) {
  const decoder = new TextDecoder('utf-8', { fatal: true })
  const block = 512 * 1024
  let tail = ''
  for (let offset = 0; offset < file.size; offset += block) {
    const data = await file.slice(offset, offset + block).arrayBuffer()
    const lines = (tail + decoder.decode(data, { stream: true })).split(/\r\n?|\n/)
    tail = lines.pop()
    if (tail.length > 16 * 1024 * 1024) {
      if (tail.trim())
        throw Error('Dòng văn bản dài quá 16 triệu ký tự. Hãy xuống dòng giữa các câu.')
      tail = ''
    }
    for (const line of lines) output.line(line)
    progress(offset + data.byteLength, file.size)
  }
  output.line(tail + decoder.decode())
}
self.onmessage = async ({ data: { file, ext, limit } }) => {
  try {
    let last = -1
    const progress = (value, total) => {
      const percent = Math.floor((value * 100) / Math.max(total, 1))
      if (percent !== last) self.postMessage({ percent: (last = percent) })
    }
    const output = sections(limit)
    await (ext === 'docx' ? docx : txt)(file, output, progress)
    self.postMessage({ parts: output.done() })
  } catch (e) {
    const message = e.message || ''
    self.postMessage({
      error: /[À-ỹ]/.test(message)
        ? message
        : ext === 'txt'
          ? 'Không đọc được TXT. Hãy lưu tệp dưới dạng UTF-8.'
          : 'Không đọc được DOCX. Hãy thử lưu lại trong Word và bỏ mật khẩu.',
    })
  }
}

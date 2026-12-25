import { localOcr, readPhotos, scanPage } from './ocr.js'
import { checkFile, sections, MAX_QUESTIONS } from './parts.js'
import { pdfLines } from './pdf-lines.js'

async function readPDF(file, { signal, report, first, last, limit, forceOcr }) {
  const pdf = await import('./pdf.min.mjs')
  signal.throwIfAborted()
  pdf.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
  const chunkSize = 256 * 1024
  let stopped = false,
    readError
  class LocalRanges extends pdf.PDFDataRangeTransport {
    async requestDataRange(start, end) {
      try {
        const chunk = await file.slice(start, end).arrayBuffer()
        if (!stopped) this.onDataRange(start, new Uint8Array(chunk))
      } catch (error) {
        if (!stopped) {
          readError = error
          stop()
        }
      }
    }
    abort() {
      stopped = true
    }
  }
  const header = new Uint8Array(await file.slice(0, chunkSize).arrayBuffer())
  signal.throwIfAborted()
  const task = pdf.getDocument({
    range: new LocalRanges(file.size, header, true),
    disableAutoFetch: true,
    disableStream: true,
    rangeChunkSize: chunkSize,
    isEvalSupported: false,
    useSystemFonts: true,
    useWasm: false,
  })
  const reader = localOcr(signal, report)
  let ocr = 0
  let destroying
  function stop() {
    stopped = true
    return (destroying ??= task.destroy().catch(() => {}))
  }
  signal.addEventListener('abort', stop, { once: true })
  try {
    const doc = await task.promise
    const end = Math.min(last || doc.numPages, doc.numPages)
    if (first > end)
      throw Error('Tệp PDF chỉ có ' + doc.numPages + ' trang. Kiểm tra khoảng trang đã chọn.')
    const output = sections(limit)
    let skipped = 0
    for (let i = first; i <= end; i++) {
      signal.throwIfAborted()
      const page = await doc.getPage(i)
      try {
        let lines = forceOcr ? '' : pdfLines((await page.getTextContent()).items)
        if (forceOcr || lines.trim().length < 8) {
          const recognized = await scanPage(page, reader, signal, i)
          lines = recognized || lines
          ocr++
        }
        if (!lines.trim()) skipped++
        for (const line of lines.split('\n')) output.line(line)
      } finally {
        page.cleanup()
      }
      report({
        label: 'Đang đọc trang ' + i + ' / ' + end,
        percent: Math.floor((100 * (i - first + 1)) / (end - first + 1)),
      })
    }
    return { parts: output.done(), pages: doc.numPages, first, end, skipped, ocr }
  } catch (e) {
    if (readError) throw Error('Không thể đọc tiếp file. Kiểm tra tệp gốc còn ở vị trí đã chọn.')
    if (e.name === 'PasswordException') throw Error('Hãy chọn bản PDF đã bỏ mật khẩu.')
    if (e.name === 'InvalidPDFException') throw Error('Tệp PDF bị lỗi hoặc chưa đúng định dạng.')
    throw e
  } finally {
    reader.close()
    signal.removeEventListener('abort', stop)
    await stop()
  }
}
function readWorker(file, ext, { signal, report, limit }) {
  return new Promise((resolve, reject) => {
    const worker = new Worker('/reader.js', { type: 'module' })
    const close = () => {
      worker.terminate()
      signal.removeEventListener('abort', cancel)
    }
    const cancel = () => {
      close()
      reject(signal.reason)
    }
    signal.addEventListener('abort', cancel, { once: true })
    worker.onmessage = ({ data }) => {
      if (data.parts) {
        close()
        resolve(data)
      } else if (data.error) {
        close()
        reject(Error(data.error))
      } else
        report({
          label: ext === 'docx' ? 'Đang đọc nội dung Word' : 'Đang đọc văn bản',
          percent: data.percent,
        })
    }
    worker.onerror = () => {
      close()
      reject(Error('Trình duyệt không mở được bộ đọc tệp. Hãy thử Chrome mới.'))
    }
    worker.postMessage({ file, ext, limit })
  })
}
export async function readFile(
  file,
  { signal, report, first = 1, last, exam, forceOcr = false, files = [file] },
) {
  signal.throwIfAborted()
  const ext = checkFile(file)
  const opts = { signal, report, first, last, forceOcr, limit: exam ? 150 : MAX_QUESTIONS }
  if (files.length > 1 || ['png', 'webp', 'jpg', 'jpeg'].includes(ext))
    return readPhotos(files, opts)
  return ext === 'pdf' ? readPDF(file, opts) : readWorker(file, ext, opts)
}

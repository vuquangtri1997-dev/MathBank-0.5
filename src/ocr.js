import { sections, checkFile } from './parts.js'

// One local worker per document. Reuse it between pages, release on cancel and error.
export function localOcr(signal, report) {
  let worker,
    stopped = false,
    progressLabel = 'Đang mở bộ đọc tiếng Việt'
  const stop = () => {
    stopped = true
    worker?.terminate()
    worker = null
  }
  signal.addEventListener('abort', stop, { once: true })
  async function recognize(canvas, label) {
    signal.throwIfAborted()
    let abort
    const cancelled = new Promise((_, reject) => {
      abort = () => reject(signal.reason)
      signal.addEventListener('abort', abort, { once: true })
    })
    async function run() {
      if (!worker) {
        report({ label: progressLabel, percent: 0 })
        const { default: engine } = await import('/assets/tesseract.esm.min.js')
        signal.throwIfAborted()
        const instance = await engine.createWorker('vie', 1, {
          workerPath: '/assets/worker.min.js',
          workerBlobURL: false,
          corePath: '/assets/tesseract-core-lstm.wasm.js',
          langPath: '/assets',
          cacheMethod: 'none',
          logger: (message) => {
            if (!stopped && message.status === 'recognizing text')
              report({ label: progressLabel, percent: Math.round(message.progress * 100) })
          },
          errorHandler: () => {},
        })
        if (stopped) {
          await instance.terminate()
          signal.throwIfAborted()
        }
        worker = instance
        await worker.setParameters({ tessedit_pageseg_mode: '6', user_defined_dpi: '300' })
      }
      progressLabel = label
      report({ label, percent: 0 })
      const { data } = await worker.recognize(canvas)
      signal.throwIfAborted()
      return data.text
        .trim()
        .normalize('NFC')
        .replace(/^(?:C[âaầấẩẫậăãáà]u|B[àaá]i)\s*([0-9]+)\s*[.:)]?\s*/gimu, 'Câu $1. ')
    }
    try {
      return await Promise.race([run(), cancelled])
    } catch (error) {
      signal.throwIfAborted()
      throw Error('Chưa đọc được chữ trên ảnh. Hãy thử ảnh rõ hơn hoặc dán văn bản bên dưới.')
    } finally {
      signal.removeEventListener('abort', abort)
    }
  }
  return {
    recognize,
    close() {
      signal.removeEventListener('abort', stop)
      stop()
    },
  }
}
function scaleFor(width, height, scale) {
  return Math.min(scale, Math.sqrt(6000000 / (width * height)), 3600 / Math.max(width, height))
}
function surface(width, height, scale) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width * scale)
  canvas.height = Math.ceil(height * scale)
  const context = canvas.getContext('2d', { alpha: false })
  context.fillStyle = 'white'
  context.fillRect(0, 0, canvas.width, canvas.height)
  return { canvas, context }
}
export async function scanPage(page, reader, signal, index) {
  const { width, height } = page.getViewport({ scale: 1 })
  const scale = scaleFor(width, height, 3)
  const { canvas, context } = surface(width, height, scale)
  const render = page.render({ canvasContext: context, viewport: page.getViewport({ scale }) })
  const cancel = () => render.cancel()
  signal.addEventListener('abort', cancel, { once: true })
  try {
    await render.promise
    return await reader.recognize(canvas, 'Đang nhận dạng trang ' + index)
  } finally {
    signal.removeEventListener('abort', cancel)
    canvas.width = canvas.height = 0
  }
}
export async function readPhotos(files, { limit, report, signal }) {
  const reader = localOcr(signal, report),
    output = sections(limit)
  let skipped = 0
  try {
    for (const [i, file] of files.entries()) {
      signal.throwIfAborted()
      if (!['jpg', 'jpeg', 'png', 'webp'].includes(checkFile(file)))
        throw Error('Khi chọn nhiều tệp, hãy chọn riêng các ảnh của cùng một đề.')
      const bitmap = await createImageBitmap(file).catch(() => {
        throw Error('Không mở được ảnh ' + file.name + '. Hãy xuất ảnh thành JPG hoặc PNG.')
      })
      const { width, height } = bitmap,
        scale = scaleFor(width, height, Math.max(1, Math.min(3, 1900 / width)))
      const { canvas, context } = surface(width, height, scale)
      try {
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
        const text = await reader.recognize(
          canvas,
          'Đang nhận dạng ảnh ' + (i + 1) + ' / ' + files.length,
        )
        if (!text) skipped++
        for (const line of text.split('\n')) output.line(line)
      } finally {
        bitmap.close()
        canvas.width = canvas.height = 0
      }
    }
    return { parts: output.done(), ocr: files.length, skipped, photos: files.map((f) => f.name) }
  } finally {
    reader.close()
  }
}

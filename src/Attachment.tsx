import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, Paperclip, Square, Volume2 } from 'lucide-react'
import type { PDFDocumentProxy, PDFDocumentLoadingTask } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { Modal } from './App'
import type { VisionTask, VisionRequest, VisionReply } from './local/vision.worker'
import './attachment.css'

export type DocumentPart = { name: string; image?: string; context?: string }
interface Props {
  localOnly: boolean
  value: DocumentPart | null
  onChange: (data: DocumentPart | null) => void
  speak: (text: string) => void
  preload: (texts: readonly string[]) => () => void
  cancel: () => void
}

const maxText = 10_000
const maxPixels = 1600

function toJpeg(canvas: HTMLCanvasElement) {
  for (const quality of [0.9, 0.78, 0.6, 0.4]) {
    const url = canvas.toDataURL('image/jpeg', quality)
    if (url.startsWith('data:image/jpeg') && url.length <= 1_800_000) return url
  }
  throw new Error('Không thể nén ảnh này.')
}

async function imagePreview(file: File) {
  const image = new Image()
  image.src = URL.createObjectURL(file)
  try {
    await image.decode()
    const scale = Math.min(1, maxPixels / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')!
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    return toJpeg(canvas)
  } finally {
    URL.revokeObjectURL(image.src)
  }
}

function Preview({
  localOnly,
  file,
  close,
  onChange,
  speak,
  preload,
  cancel,
}: Omit<Props, 'value'> & { file: File; close: () => void }) {
  const [pdf, setPdf] = useState<PDFDocumentProxy>()
  const [page, setPage] = useState(1)
  const [image, setImage] = useState('')
  const [text, setText] = useState('')
  const [truncated, setTruncated] = useState(false)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [task, setTask] = useState<VisionTask | null>(null)
  const [progress, setProgress] = useState('')
  const [converted, setConverted] = useState(false)
  const localImage = useRef(localOnly).current || localOnly
  const editor = useRef<HTMLTextAreaElement>(null)

  // Warm just the opening phrase of the visible page or selected excerpt.
  // The conversation player holds it in memory only.
  useEffect(() => {
    const area = editor.current
    if (!area || busy || task || !text.trim()) return
    let release: (() => void) | undefined
    let timer: number
    function schedule() {
      window.clearTimeout(timer)
      release?.()
      timer = window.setTimeout(() => {
        release = preload([excerpt()])
      }, 350)
    }
    schedule()
    area.addEventListener('select', schedule)
    return () => {
      area.removeEventListener('select', schedule)
      window.clearTimeout(timer)
      release?.()
    }
  }, [busy, task, text, preload])

  useEffect(() => {
    let disposed = false
    let task: PDFDocumentLoadingTask | undefined
    async function openFile() {
      if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
        const pdfjs = await import('pdfjs-dist')
        const data = await file.arrayBuffer()
        if (disposed) return
        pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
        task = pdfjs.getDocument({ data, useWasm: false })
        const document = await task.promise
        if (!disposed) setPdf(document)
      } else {
        const url = await imagePreview(file)
        if (!disposed) {
          setImage(url)
          setBusy(false)
        }
      }
    }
    openFile().catch((reason) => {
      if (disposed) return
      setBusy(false)
      setError(
        reason?.name === 'PasswordException'
          ? 'Tệp PDF có mật khẩu. Hãy dùng bản đã mở khóa.'
          : 'Không thể mở tệp. Hãy chọn một ảnh hoặc tệp PDF khác.',
      )
    })
    return () => {
      disposed = true
      void task?.destroy()
    }
  }, [file])

  useEffect(() => {
    if (!pdf) return
    let disposed = false
    async function readPage(document: PDFDocumentProxy) {
      const sheet = await document.getPage(page)
      const content = await sheet.getTextContent()
      if (disposed) return
      const excerpt = content.items
        .map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : ''))
        .join('')
        .trim()
      if (excerpt) {
        setText(excerpt.slice(0, maxText))
        setTruncated(excerpt.length > maxText)
      } else {
        // Scanned page. Only this page goes to the vision model.
        const { width, height } = sheet.getViewport({ scale: 1 })
        const viewport = sheet.getViewport({ scale: maxPixels / Math.max(width, height) })
        const canvas = window.document.createElement('canvas')
        canvas.width = Math.round(viewport.width)
        canvas.height = Math.round(viewport.height)
        await sheet.render({ canvas, viewport }).promise
        if (!disposed) setImage(toJpeg(canvas))
      }
      sheet.cleanup()
    }
    readPage(pdf)
      .catch(() => {
        if (!disposed) setError('Không thể đọc trang này. Hãy thử một trang khác.')
      })
      .finally(() => {
        if (!disposed) setBusy(false)
      })
    return () => {
      disposed = true
    }
  }, [pdf, page])

  // A new worker per analysis lets a page change or closing the preview free the model.
  useEffect(() => {
    if (!task || !image) return
    let worker: Worker | undefined
    let timeout: number
    let disposed = false
    const fail = (message = 'Chưa đọc được ảnh. Thử lại hoặc nhập chữ bên dưới.') => {
      if (disposed) return
      setError(message)
      setConverted(true)
      setTask(null)
    }
    function wait(label: string) {
      setProgress(label)
      window.clearTimeout(timeout)
      timeout = window.setTimeout(
        () => fail('Phân tích quá lâu. Thử lại hoặc nhập chữ bên dưới.'),
        180_000,
      )
    }
    setError('')
    wait('Đang chuẩn bị mô hình ảnh…')
    try {
      worker = new Worker(new URL('./local/vision.worker.ts', import.meta.url), { type: 'module' })
      worker.onerror = worker.onmessageerror = () => fail()
      worker.onmessage = ({ data }: MessageEvent<VisionReply>) => {
        if (disposed) return
        if ('progress' in data) return wait(data.progress)
        if ('error' in data) return fail(data.error)
        setText(data.text)
        setConverted(true)
        setTask(null)
      }
      worker.postMessage({ image, task } satisfies VisionRequest)
    } catch {
      fail()
    }
    return () => {
      disposed = true
      worker?.terminate()
      window.clearTimeout(timeout)
    }
  }, [image, task])

  function changePage(next: number) {
    if (!pdf || next === page || next < 1 || next > pdf.numPages || !Number.isInteger(next)) return
    cancel()
    setTask(null)
    setConverted(false)
    setImage('')
    setText('')
    setTruncated(false)
    setError('')
    setBusy(true)
    setPage(next)
  }

  function analyzeImage(next: VisionTask) {
    // Analysis can replace the excerpt and hides its playback controls.
    cancel()
    setTask(next)
  }

  function excerpt() {
    const area = editor.current
    if (area && area.selectionEnd > area.selectionStart) {
      return text.slice(area.selectionStart, area.selectionEnd).trim() || text.trim()
    }
    return text.trim()
  }

  function attach() {
    const name = pdf ? file.name + ' · Trang ' + page : file.name
    const context = excerpt()
    if (image && !localImage) onChange({ name, image })
    else if (context) onChange({ name, context: localImage ? context.slice(0, 900) : context })
    else return
    close()
  }

  return (
    <Modal title="Xem trước tài liệu" close={close}>
      <div className="attach-preview">
        <h2>Đính kèm tài liệu</h2>
        <p className="muted attach-name" title={file.name}>
          {file.name}
        </p>
        {pdf && (
          <div className="attach-pager">
            <button
              className="icon"
              type="button"
              disabled={page === 1}
              onClick={() => changePage(page - 1)}
              aria-label="Trang trước"
            >
              <ChevronLeft size={18} />
            </button>
            Trang
            <input
              key={page}
              type="number"
              min={1}
              max={pdf.numPages}
              defaultValue={page}
              aria-label="Số trang"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  e.currentTarget.blur()
                }
              }}
              onBlur={(e) => {
                changePage(e.target.valueAsNumber)
                e.target.value = String(page)
              }}
            />
            / {pdf.numPages}
            <button
              className="icon"
              type="button"
              disabled={page === pdf.numPages}
              onClick={() => changePage(page + 1)}
              aria-label="Trang tiếp theo"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
        {busy && <p role="status">Đang đọc tệp…</p>}
        {error && (
          <p className="warning" role="alert">
            {error}
          </p>
        )}
        {image && <img className="attach-image" src={image} alt="Ảnh xem trước" />}
        {image && localImage && (
          <>
            <p className="muted">Ảnh được xử lý trên máy. Lần đầu tải khoảng 280 MB.</p>
            <div className="attach-actions">
              {task ? (
                <>
                  <span role="status">{progress}</span>
                  <button className="text-link" type="button" onClick={() => setTask(null)}>
                    Hủy
                  </button>
                </>
              ) : (
                <>
                  <button className="pill" type="button" onClick={() => analyzeImage('<OCR>')}>
                    Đọc chữ
                  </button>
                  <button className="pill" type="button" onClick={() => analyzeImage('<CAPTION>')}>
                    Mô tả ảnh
                  </button>
                </>
              )}
            </div>
          </>
        )}
        {!busy && !task && ((!image && !error) || converted) && (
          <>
            <p className="muted">
              {truncated && 'Hiển thị 10.000 ký tự đầu. '}Kiểm tra, chỉnh sửa hoặc bôi đen đoạn cần dùng.
              {localImage && ' AI nhận tối đa 900 ký tự đầu của đoạn đã chọn.'}
            </p>
            <textarea
              ref={editor}
              aria-label="Nội dung cần đính kèm"
              value={text}
              maxLength={maxText}
              onChange={(e) => {
                if (!e.target.value.trim()) cancel()
                setText(e.target.value)
              }}
            />
          </>
        )}
        <div className="attach-actions">
          {text.trim() && !task && (
            <>
              <button
                className="text-link"
                type="button"
                onClick={() => {
                  cancel()
                  speak(excerpt())
                }}
              >
                <Volume2 size={17} /> Nghe mẫu
              </button>
              <button className="icon" type="button" onClick={cancel} aria-label="Dừng đọc">
                <Square size={14} />
              </button>
            </>
          )}
          <button
            type="button"
            className="primary"
            disabled={busy || !!task || ((!image || localImage) && !text.trim())}
            onClick={attach}
          >
            Đính kèm
          </button>
        </div>
      </div>
    </Modal>
  )
}

export function Attachment({ localOnly, value, onChange, speak, preload, cancel }: Props) {
  const picker = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const label = value ? 'Chọn tệp thay thế' : 'Đính kèm ảnh hoặc PDF'
  return (
    <>
      <button
        type="button"
        className="icon attach-trigger"
        title={label}
        aria-label={label}
        onClick={() => picker.current?.click()}
      >
        <Paperclip size={19} />
      </button>
      <input
        ref={picker}
        type="file"
        hidden
        accept="image/jpeg,image/png,image/webp,image/gif,application/pdf,.pdf"
        onChange={(e) => {
          const selected = e.target.files?.[0]
          if (selected) {
            cancel()
            setFile(selected)
          }
          e.target.value = ''
        }}
      />
      {file &&
        createPortal(
          <Preview
            localOnly={localOnly}
            file={file}
            close={() => {
              cancel()
              setFile(null)
            }}
            onChange={onChange}
            speak={speak}
            preload={preload}
            cancel={cancel}
          />,
          document.body,
        )}
    </>
  )
}

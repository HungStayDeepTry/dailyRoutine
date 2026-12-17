import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, Paperclip, Square, Volume2 } from 'lucide-react'
import type { PDFDocumentProxy, PDFDocumentLoadingTask } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { Modal } from './App'
import './attachment.css'

export type DocumentPart = { name: string; image?: string; context?: string }
interface Props {
  value: DocumentPart | null
  onChange: (data: DocumentPart | null) => void
  speak: (text: string) => void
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
  file,
  close,
  onChange,
  speak,
  cancel,
}: Omit<Props, 'value'> & { file: File; close: () => void }) {
  const [pdf, setPdf] = useState<PDFDocumentProxy>()
  const [page, setPage] = useState(1)
  const [image, setImage] = useState('')
  const [text, setText] = useState('')
  const [truncated, setTruncated] = useState(false)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const editor = useRef<HTMLTextAreaElement>(null)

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

  function changePage(next: number) {
    if (!pdf || next === page || next < 1 || next > pdf.numPages || !Number.isInteger(next)) return
    cancel()
    setImage('')
    setText('')
    setTruncated(false)
    setError('')
    setBusy(true)
    setPage(next)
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
    onChange(image ? { name, image } : { name, context: excerpt() })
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
        {image && <img className="attach-image" src={image} alt="Ảnh sẽ gửi kèm" />}
        {!busy && !image && !error && (
          <>
            <p className="muted">
              {truncated && 'Hiển thị 10.000 ký tự đầu. '}Chỉnh sửa hoặc bôi đen đoạn cần nghe và đính
              kèm.
            </p>
            <textarea
              ref={editor}
              aria-label="Nội dung cần đính kèm"
              value={text}
              maxLength={maxText}
              onChange={(e) => setText(e.target.value)}
            />
          </>
        )}
        <div className="attach-actions">
          {text && (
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
            disabled={busy || (!image && !text.trim())}
            onClick={attach}
          >
            Đính kèm
          </button>
        </div>
      </div>
    </Modal>
  )
}

export function Attachment({ value, onChange, speak, cancel }: Props) {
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
          if (selected) setFile(selected)
          e.target.value = ''
        }}
      />
      {file &&
        createPortal(
          <Preview
            file={file}
            close={() => {
              cancel()
              setFile(null)
            }}
            onChange={onChange}
            speak={speak}
            cancel={cancel}
          />,
          document.body,
        )}
    </>
  )
}

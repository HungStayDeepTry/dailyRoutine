import { useCallback, useEffect, useRef, useState } from 'react'
import { listenWithBrowser, listenWithVad } from './listen'
import { Playback } from './playback'
import { recordClip } from './pronunciation'

export { assessPronunciation } from './pronunciation'

interface VoiceOptions {
  online: boolean
  level: string
  speed: number
  neural: boolean
  onText: (text: string, seconds?: number) => void
  onInterrupt: () => void
}

function explain(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError') return 'Hãy cấp quyền micro cho trang này rồi thử lại.'
    if (error.name === 'NotFoundError') return 'Chưa tìm thấy micro trên thiết bị.'
    if (error.name === 'NotReadableError')
      return 'Micro đang bận. Hãy đóng ứng dụng khác đang dùng micro.'
  }
  if (error instanceof Error && /[ăâđêôơưạ-ỹ]/i.test(error.message)) return error.message
  return 'Chưa thể khởi động micro. Kiểm tra kết nối và quyền truy cập.'
}

export function useVoice(options: VoiceOptions) {
  const latest = useRef(options)
  latest.current = options

  const [active, setActive] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [recordingSample, setRecordingSample] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('Sẵn sàng')
  const [lastRecording, setLastRecording] = useState<string | null>(null)
  const recordingUrl = useRef<string | null>(null)
  const [player] = useState(() => new Playback(setSpeaking, setError))
  const session = useRef<AbortController | null>(null)

  const saveClip = useCallback((audio: Blob) => {
    if (recordingUrl.current) URL.revokeObjectURL(recordingUrl.current)
    recordingUrl.current = URL.createObjectURL(audio)
    setLastRecording(recordingUrl.current)
    return recordingUrl.current
  }, [])

  const stop = useCallback(() => {
    session.current?.abort()
    session.current = null
    player.cancel()
    setActive(false)
    setRecordingSample(false)
    setStatus('Sẵn sàng')
  }, [player])

  useEffect(
    () => () => {
      session.current?.abort()
      session.current = null
      player.dispose()
      if (recordingUrl.current) URL.revokeObjectURL(recordingUrl.current)
    },
    [player],
  )

  const start = useCallback(async () => {
    if (session.current) return
    setError('')
    setActive(true)
    setStatus('Đang kết nối')
    const controller = new AbortController()
    const { signal } = controller
    session.current = controller
    const onError = (message: string) => {
      if (!signal.aborted) {
        stop()
        setError(message)
      }
    }
    try {
      if (!navigator.mediaDevices?.getUserMedia)
        throw new Error('Cần mở trang qua HTTPS hoặc localhost để dùng micro.')
      const call = {
        signal,
        player,
        level: latest.current.level,
        onStatus: setStatus,
        onError,
        onText: (text: string, seconds?: number) => latest.current.onText(text, seconds),
        onClip: saveClip,
        onInterrupt: () => {
          player.cancel()
          latest.current.onInterrupt()
        },
      }
      if (latest.current.online) await listenWithVad(call)
      else listenWithBrowser(call)
    } catch (error) {
      onError(explain(error))
    }
  }, [player, saveClip, stop])

  const recordSample = useCallback(async () => {
    stop()
    setError('')
    const controller = new AbortController()
    session.current = controller
    try {
      const clip = await recordClip(controller.signal, () => {
        setRecordingSample(true)
        setStatus('Đang thu mẫu · 5 giây')
      })
      controller.signal.throwIfAborted()
      return saveClip(clip)
    } catch (error) {
      if (controller.signal.aborted) throw new Error('Đã dừng thu âm.')
      throw new Error(explain(error))
    } finally {
      if (session.current === controller) {
        session.current = null
        setRecordingSample(false)
        setStatus('Sẵn sàng')
      }
    }
  }, [saveClip, stop])

  const speak = useCallback(
    (text: string) => {
      const { speed, neural } = latest.current
      if (neural) player.unlock()
      player.speak(text, speed, neural)
    },
    [player],
  )

  const cancel = useCallback(() => player.cancel(), [player])
  return {
    active,
    speaking,
    recordingSample,
    error,
    lastRecording,
    status: speaking ? 'Đang đọc' : status,
    start,
    stop,
    speak,
    cancel,
    recordSample,
  }
}

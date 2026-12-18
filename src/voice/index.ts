import { useCallback, useEffect, useRef, useState } from 'react'
import { listenWithBrowser, listenWithVad } from './listen'
import { Playback, type PlaybackState } from './playback'
export { prepareVoice } from './models'
import { recordClip } from './pronunciation'

export { assessPronunciation } from './pronunciation'

interface VoiceOptions {
  online: boolean
  level: string
  speed: number
  voice?: 'heart' | 'device'
  privateAudio?: boolean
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
  const [playback, setPlayback] = useState<PlaybackState>('idle')
  const [recordingSample, setRecordingSample] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('Sẵn sàng')
  const [lastRecording, setLastRecording] = useState<{ url: string; text: string } | null>(null)
  const recordingUrl = useRef<string | null>(null)
  const [player] = useState(() => new Playback(setPlayback, setError, options.privateAudio))
  const session = useRef<AbortController | null>(null)

  const clearRecording = useCallback(() => {
    if (recordingUrl.current) URL.revokeObjectURL(recordingUrl.current)
    recordingUrl.current = null
    setLastRecording(null)
  }, [])

  const saveClip = useCallback((audio: Blob, text: string) => {
    if (recordingUrl.current) URL.revokeObjectURL(recordingUrl.current)
    recordingUrl.current = URL.createObjectURL(audio)
    setLastRecording({ url: recordingUrl.current, text: text.trim() })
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

  const unlock = useCallback(() => {
    if (typeof AudioContext !== 'undefined') player.unlock()
  }, [player])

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
      unlock()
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
      else
        listenWithBrowser({
          ...call,
          onUnavailable() {
            if (signal.aborted) return
            void listenWithVad(call, true).catch((error) => onError(explain(error)))
          },
        })
    } catch (error) {
      onError(explain(error))
    }
  }, [player, saveClip, stop, unlock])

  const recordSample = useCallback(async (text: string) => {
    stop()
    setError('')
    // Lock the controls while the permission prompt is open too.
    setRecordingSample(true)
    setStatus('Đang chuẩn bị micro')
    const controller = new AbortController()
    session.current = controller
    try {
      const clip = await recordClip(controller.signal, () => {
        setStatus('Đang thu mẫu · 5 giây')
      })
      controller.signal.throwIfAborted()
      saveClip(clip, text)
    } catch (error) {
      if (controller.signal.aborted) return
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
      const { speed, voice } = latest.current
      setError('')
      if (voice !== 'device') unlock()
      player.speak(text, speed, voice !== 'device')
    },
    [player, unlock],
  )

  const preload = useCallback(
    (texts: readonly string[], activePractice = false) => {
      const { speed, voice } = latest.current
      if (voice === 'device') {
        window.speechSynthesis?.getVoices()
        return () => {}
      }
      return player.preload(texts, speed, activePractice)
    },
    [player, options.speed, options.voice],
  )

  const cancel = useCallback(() => player.cancel(), [player])
  return {
    active,
    speaking: playback !== 'idle',
    playing: playback === 'playing',
    recordingSample,
    error,
    lastRecording,
    clearRecording,
    status:
      playback === 'playing'
        ? 'Đang nói'
        : playback === 'preparing'
          ? 'Đang chuẩn bị giọng nói'
          : status,
    unlock,
    start,
    stop,
    speak,
    preload,
    cancel,
    recordSample,
  }
}

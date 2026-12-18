import { localTranscriber } from './transcriber'
import type { Playback } from './playback'

export const micConstraints = {
  audio: { channelCount: 1, noiseSuppression: true, echoCancellation: true, autoGainControl: true },
}

interface Call {
  signal: AbortSignal
  level: string
  player: Playback
  onStatus: (label: string) => void
  onText: (text: string, seconds?: number) => void
  onClip: (file: Blob, text: string) => void
  onInterrupt: () => void
  onError: (message: string) => void
  onUnavailable?: () => void
}

const listening = 'Đang lắng nghe'
const filler = /^(?:h+m+|m+[- ]?h*m+|uh[- ]?huh|um+|uh+|ah+)[.!?]*$/i

async function transcribe(file: Blob, signal: AbortSignal): Promise<string> {
  const response = await fetch('/api/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'audio/wav' },
    body: file,
    signal,
  })
  const result = await response.json().catch(() => null)
  if (!response.ok || typeof result?.text !== 'string') {
    throw new Error(result?.error || 'Chưa nghe được đoạn này. Thử nói lại hoặc nhập tin nhắn.')
  }
  return result.text.trim()
}

export async function listenWithVad(call: Call, onDevice = false) {
  const { player, signal } = call
  const context = player.unlock()
  const stream = await navigator.mediaDevices.getUserMedia(micConstraints)
  const release = () => stream.getTracks().forEach((t) => t.stop())
  if (signal.aborted) return release()
  signal.addEventListener('abort', release, { once: true })
  stream.getAudioTracks()[0].onended = () => call.onError('Micro đã ngắt kết nối.')
  call.onStatus(
    onDevice ? 'Đang chuẩn bị nhận diện trên máy · Lần đầu khoảng 60 MB' : 'Đang chuẩn bị micro',
  )
  const local = onDevice ? localTranscriber(signal) : undefined
  // Whisper can load while the detector initializes. Its transcription queue
  // already waits for readiness, so retain a first utterance during warmup.
  void local?.ready.catch(() => {}) // Report below once the detector has cleanup attached.
  const { MicVAD, utils } = await import('@ricky0123/vad-web')
  if (signal.aborted) return

  // Multiples of the detector's 32 ms frame, retaining extra thinking time
  // for learners who pause between words.
  const delay = { beginner: 960, intermediate: 544, advanced: 416 }
  const level = call.level.toLowerCase() as keyof typeof delay
  const patience = delay[level] ?? delay.intermediate
  let inTurn = false
  let speechFrames = 0
  let interrupted = false
  let enteredDuringPlayback = false
  let ignoreTurn = false
  let resumeAt = 0
  let transcription = Promise.resolve()

  const detector = await MicVAD.new({
    model: 'v5',
    baseAssetPath: import.meta.env.BASE_URL + 'voice-assets/',
    onnxWASMBasePath: import.meta.env.BASE_URL + 'voice-assets/',
    ortConfig: (ort) => {
      ort.env.wasm.numThreads = 1
    },
    audioContext: context,
    getStream: async () => stream,
    minSpeechMs: 160,
    redemptionMs: patience,
    preSpeechPadMs: 230,
    positiveSpeechThreshold: 0.65,
    negativeSpeechThreshold: 0.4,
    onSpeechStart() {
      inTurn = true
      interrupted = false
      speechFrames = 0
      enteredDuringPlayback = player.speaking
      ignoreTurn = onDevice && (enteredDuringPlayback || performance.now() < resumeAt)
    },
    onFrameProcessed({ isSpeech }) {
      if (onDevice && player.speaking) {
        resumeAt = performance.now() + 220
        if (inTurn) ignoreTurn = true
      }
      // A V5 frame is 32 ms. Tolerate short acknowledgements over playback.
      if (!inTurn || ignoreTurn || interrupted || signal.aborted || isSpeech < 0.65) return
      if (++speechFrames < (enteredDuringPlayback ? 11 : 5)) return
      interrupted = true
      call.onInterrupt()
      call.onStatus('Đang nghe bạn nói')
    },
    onVADMisfire() {
      inTurn = false
      if (!signal.aborted) call.onStatus(listening)
    },
    onSpeechEnd(samples) {
      inTurn = false
      if (signal.aborted || ignoreTurn) return
      const overlap = enteredDuringPlayback
      const didInterrupt = interrupted
      // Trim only the trailing silence observed by VAD. 16 kHz mono.
      const audio = samples.subarray(0, Math.max(1, samples.length - (patience - 150) * 16))
      const toWav = (part: Float32Array) =>
        new Blob([utils.encodeWAV(part, 1, 16000, 1, 16)], { type: 'audio/wav' })
      const clip = toWav(audio)
      call.onStatus('Đang nhận diện lời nói')
      // Preserve utterance order and keep each upload below the server limit.
      transcription = transcription
        .then(async () => {
          const parts: string[] = []
          const chunk = (local ? 24 : 110) * 16000
          for (let offset = 0; offset < audio.length; offset += chunk) {
            if (signal.aborted) return
            const part = audio.subarray(offset, offset + chunk)
            parts.push(
              local
                ? await local.transcribe(part)
                : await transcribe(part.length === audio.length ? clip : toWav(part), signal),
            )
          }
          if (signal.aborted) return
          const text = parts.join(' ').trim()
          call.onStatus(listening)
          if (!text || (overlap && (filler.test(text) || player.likelyEcho(text)))) return
          call.onClip(clip, text)
          if (!didInterrupt) call.onInterrupt()
          call.onText(text, audio.length / 16000)
        })
        .catch((error) => {
          if (!signal.aborted) call.onError(error.message)
        })
    },
  })
  const cleanup = () => {
    void detector.destroy().catch(() => release())
  }
  if (signal.aborted) cleanup()
  else {
    signal.addEventListener('abort', cleanup, { once: true })
    await local?.ready
    if (!signal.aborted && !inTurn) call.onStatus(listening)
  }
}

// Recognition is still vendor-prefixed in several browsers.
interface Recognition {
  lang: string
  onspeechstart: (() => void) | null
  onspeechend: (() => void) | null
  continuous: boolean
  interimResults: boolean
  onresult: (event: { results: SpeechRecognitionResultList }) => void
  onerror: (event: { error: string }) => void
  onend: () => void
  start(): void
  abort(): void
}

export function listenWithBrowser(call: Call) {
  const browser = window as Window & {
    SpeechRecognition?: new () => Recognition
    webkitSpeechRecognition?: new () => Recognition
  }
  const Recognizer = browser.SpeechRecognition ?? browser.webkitSpeechRecognition
  const { player, signal } = call
  if (signal.aborted) return
  if (!Recognizer) {
    if (call.onUnavailable) return call.onUnavailable()
    throw new Error('Trình duyệt chưa hỗ trợ nhận diện lời nói. Thử Chrome hoặc gửi tin nhắn.')
  }

  let current: Recognition | undefined
  let resumeAt = 0
  let quickEnds = 0
  let timer: number

  // A retired recognizer may still deliver late results, errors and an end event.
  function pause(ms: number) {
    resumeAt = performance.now() + ms
    const previous = current
    current = undefined
    previous?.abort()
  }

  function stop() {
    window.clearInterval(timer)
    signal.removeEventListener('abort', stop)
    pause(0)
  }

  function failed(error: string) {
    stop()
    if (
      call.onUnavailable &&
      ['network', 'language-not-supported', 'service-not-allowed', 'premature-end', 'start'].includes(
        error,
      )
    ) {
      return call.onUnavailable()
    }
    const message =
      error === 'not-allowed' || error === 'service-not-allowed'
        ? 'Cho phép dùng micro và nhận diện lời nói trong trình duyệt.'
        : error === 'audio-capture'
          ? 'Không thể dùng micro. Kiểm tra thiết bị và các ứng dụng đang thu âm.'
          : 'Micro đã tạm dừng. Kiểm tra kết nối rồi thử lại.'
    call.onError(message)
  }

  function startWindow(mic: Recognition, started: number) {
    current = mic
    mic.lang = 'en-US'
    mic.continuous = false
    mic.interimResults = true
    let speechStarted = 0
    let speechEnded = 0
    let interrupted = false
    mic.onspeechstart = () => {
      if (current !== mic || player.speaking) return
      speechStarted = performance.now()
      call.onStatus('Đang nghe bạn nói')
    }
    mic.onspeechend = () => {
      if (current !== mic || player.speaking) return
      speechEnded = performance.now()
      call.onStatus('Đang nhận diện lời nói')
    }
    mic.onresult = ({ results }) => {
      if (current !== mic || signal.aborted) return
      if (player.speaking) return pause(240)
      const result = results[results.length - 1]
      const text = result?.[0]?.transcript.trim()
      if (!text || player.likelyEcho(text)) return
      if (!interrupted) {
        interrupted = true
        call.onInterrupt()
      }
      if (!result.isFinal) return
      quickEnds = 0
      pause(150)
      const seconds = speechStarted
        ? ((speechEnded || performance.now()) - speechStarted) / 1000
        : undefined
      call.onText(text, seconds)
    }
    mic.onerror = ({ error }) => {
      if (current !== mic || error === 'no-speech') return
      if (error === 'aborted' && player.speaking) return pause(240)
      failed(error)
    }
    mic.onend = () => {
      if (current !== mic) return
      current = undefined
      const now = performance.now()
      quickEnds = now - started < 800 ? quickEnds + 1 : 0
      if (quickEnds >= 4) return failed('premature-end')
      resumeAt = now + 150 * (quickEnds + 1)
    }
    mic.start()
    if (current === mic) call.onStatus(listening)
  }

  // Stop capture during playback, then allow a short echo tail before the next turn.
  const listen = () => {
    if (signal.aborted) return
    if (player.speaking) return pause(240)
    const now = performance.now()
    if (current || now < resumeAt) return
    try {
      startWindow(new Recognizer(), now)
    } catch (error) {
      failed(error instanceof DOMException && error.name === 'NotAllowedError' ? 'not-allowed' : 'start')
    }
  }
  signal.addEventListener('abort', stop, { once: true })
  timer = window.setInterval(listen, 100)
  listen()
}

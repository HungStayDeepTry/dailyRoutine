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
  onClip: (file: Blob) => void
  onInterrupt: () => void
  onError: (message: string) => void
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

export async function listenWithVad(call: Call) {
  const { player, signal } = call
  const context = player.unlock()
  const stream = await navigator.mediaDevices.getUserMedia(micConstraints)
  const release = () => stream.getTracks().forEach((t) => t.stop())
  if (signal.aborted) return release()
  signal.addEventListener('abort', release, { once: true })
  stream.getAudioTracks()[0].onended = () => call.onError('Micro đã ngắt kết nối.')
  call.onStatus('Đang chuẩn bị micro')
  const { MicVAD, utils } = await import('@ricky0123/vad-web')
  if (signal.aborted) return

  const delay = { beginner: 1600, intermediate: 1100, advanced: 750 }
  const level = call.level.toLowerCase() as keyof typeof delay
  const patience = delay[level] ?? delay.intermediate
  let inTurn = false
  let speechFrames = 0
  let interrupted = false
  let enteredDuringPlayback = false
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
    },
    onFrameProcessed({ isSpeech }) {
      // A V5 frame is 32 ms. Tolerate short acknowledgements over playback.
      if (!inTurn || interrupted || signal.aborted || isSpeech < 0.65) return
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
      if (signal.aborted) return
      const overlap = enteredDuringPlayback
      const didInterrupt = interrupted
      // Trim only the trailing silence observed by VAD. 16 kHz mono.
      const audio = samples.subarray(0, Math.max(1, samples.length - (patience - 150) * 16))
      const toWav = (part: Float32Array) =>
        new Blob([utils.encodeWAV(part, 1, 16000, 1, 16)], { type: 'audio/wav' })
      call.onClip(toWav(audio))
      call.onStatus('Đang nhận diện lời nói')
      // Preserve utterance order and keep each upload below the server limit.
      transcription = transcription
        .then(async () => {
          const parts: string[] = []
          const chunk = 110 * 16000
          for (let offset = 0; offset < audio.length; offset += chunk) {
            if (signal.aborted) return
            parts.push(await transcribe(toWav(audio.subarray(offset, offset + chunk)), signal))
          }
          if (signal.aborted) return
          const text = parts.join(' ').trim()
          call.onStatus(listening)
          if (!text || (overlap && (filler.test(text) || player.likelyEcho(text)))) return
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
    call.onStatus(listening)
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
  if (!Recognizer) {
    throw new Error('Trình duyệt chưa hỗ trợ nhận diện lời nói. Thử Chrome hoặc gửi tin nhắn.')
  }
  const recognizer = new Recognizer()
  const { player, signal } = call
  recognizer.lang = 'en-US'
  recognizer.continuous = false
  recognizer.interimResults = true
  let interrupted = false
  let retry: number | undefined
  let speechStarted = 0
  let speechEnded = 0
  recognizer.onspeechstart = () => {
    speechStarted = performance.now()
    speechEnded = 0
  }
  recognizer.onspeechend = () => {
    speechEnded = performance.now()
  }
  recognizer.onresult = ({ results }) => {
    if (signal.aborted) return
    const result = results[results.length - 1]
    const text = result[0].transcript.trim()
    if (!text || player.likelyEcho(text) || (player.speaking && filler.test(text))) return
    if (!interrupted) {
      interrupted = true
      call.onInterrupt()
    }
    if (result.isFinal) {
      const seconds = speechStarted
        ? ((speechEnded || performance.now()) - speechStarted) / 1000
        : undefined
      call.onText(text, seconds)
    }
  }
  recognizer.onerror = ({ error }) => {
    if (signal.aborted || error === 'no-speech') return
    const message =
      error === 'not-allowed' || error === 'service-not-allowed'
        ? 'Cho phép dùng micro và nhận diện lời nói trong trình duyệt.'
        : 'Trình duyệt chưa nhận được lời nói. Kiểm tra micro và kết nối rồi thử lại.'
    call.onError(message)
  }
  recognizer.onend = () => {
    if (signal.aborted) return
    interrupted = false
    retry = window.setTimeout(() => {
      if (signal.aborted) return
      try {
        recognizer.start()
      } catch {
        call.onError('Đã tạm dừng micro. Bấm lại để tiếp tục.')
      }
    }, 200)
  }
  signal.addEventListener(
    'abort',
    () => {
      window.clearTimeout(retry)
      recognizer.abort()
    },
    { once: true },
  )
  recognizer.start()
  call.onStatus(listening)
}

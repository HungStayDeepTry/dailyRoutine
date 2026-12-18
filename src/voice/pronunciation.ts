import { micConstraints } from './listen'
import { infer } from './models'

export async function recordClip(signal: AbortSignal, started: () => void) {
  if (!navigator.mediaDevices || !window.MediaRecorder) {
    throw new Error('Thiết bị này chưa hỗ trợ thu âm. Hãy mở web qua HTTPS và thử lại.')
  }
  const stream = await navigator.mediaDevices.getUserMedia(micConstraints)
  try {
    signal.throwIfAborted()
    const recorder = new MediaRecorder(stream)
    return await new Promise<Blob>((resolve, reject) => {
      const parts: Blob[] = []
      const stop = () => {
        if (recorder.state !== 'inactive') recorder.stop()
      }
      recorder.ondataavailable = (event) => parts.push(event.data)
      recorder.onerror = () => reject(new Error('Không thu được âm thanh. Hãy thử lại.'))
      recorder.start()
      started()
      signal.addEventListener('abort', stop, { once: true })
      const timer = window.setTimeout(stop, 5000)
      recorder.onstop = () => {
        window.clearTimeout(timer)
        signal.removeEventListener('abort', stop)
        if (signal.aborted) reject(new Error('Đã dừng thu âm.'))
        else resolve(new Blob(parts, { type: recorder.mimeType }))
      }
    })
  } finally {
    stream.getTracks().forEach((track) => track.stop())
  }
}

const mouthTips: Record<string, string> = {
  θ: 'Đặt nhẹ đầu lưỡi giữa hai hàm răng rồi thổi hơi ra, không rung cổ.',
  ð: 'Đặt nhẹ đầu lưỡi giữa hai hàm răng và phát âm có rung cổ.',
  ɹ: 'Kéo đầu lưỡi hơi lùi vào trong, tránh chạm vòm miệng.',
  r: 'Kéo đầu lưỡi hơi lùi vào trong, tránh chạm vòm miệng.',
  l: 'Chạm đầu lưỡi vào lợi ngay sau răng trên, để khí thoát hai bên.',
  s: 'Đưa hai hàm răng sát nhau và đẩy hơi qua khe hẹp, không rung cổ.',
  z: 'Giữ khẩu hình /s/ và thêm độ rung ở cổ.',
  ʃ: 'Chu môi nhẹ, nâng phần trước của lưỡi rồi đẩy hơi ra.',
  v: 'Chạm răng trên vào môi dưới và phát âm có rung cổ.',
  f: 'Chạm răng trên vào môi dưới và thổi hơi, không rung cổ.',
  æ: 'Mở hàm rộng hơn, để lưỡi thấp và hơi đưa về phía trước.',
  ɪ: 'Thả lỏng môi và phát âm ngắn, nhẹ hơn /i/.',
  ŋ: 'Nâng cuống lưỡi sát vòm mềm để hơi đi qua mũi.',
}

function compare(expected: string, actual: string) {
  if (!actual || !expected) return 'Chưa nghe rõ. Hãy thử lại với một câu ngắn hơn.'
  const report = 'Mẫu tham khảo · /' + expected + '/\nBản thu · /' + actual + '/\n\n'
  const target = expected.split(/\s+/)
  const received = actual.split(/\s+/)
  // Guide practice with one underrepresented sound rather than grading an accent.
  const remaining = [...received]
  const missing = target.filter((phone) => {
    const match = remaining.indexOf(phone)
    if (match < 0) return true
    remaining.splice(match, 1)
    return false
  })
  if (missing.length > target.length / 2 || received.length > target.length * 1.5) {
    return report + 'Hai bản thu khá khác nhau. Hãy nghe mẫu và thử lại cùng một cụm từ ở nơi yên tĩnh.'
  }
  if (!missing.length) {
    return report + 'Đã nhận diện đủ các âm trong mẫu. Hãy nghe lại để đối chiếu thứ tự âm và nhịp điệu.'
  }
  const phone = missing.find((sound) => mouthTips[sound]) ?? missing[0]
  return (
    report +
    'Thử nghe lại âm /' +
    phone +
    '/ trong câu mẫu. ' +
    (mouthTips[phone] ?? 'Đọc chậm từng cụm, sau đó ghép lại cả câu.')
  )
}

async function referencePhones(phrase: string, signal: AbortSignal) {
  const { rate, samples } = await infer({ text: phrase, speed: 0.9 })
  signal.throwIfAborted()
  const render = new OfflineAudioContext(1, Math.ceil((samples.length * 16000) / rate), 16000)
  const audio = render.createBuffer(1, samples.length, rate)
  audio.getChannelData(0).set(samples)
  const source = render.createBufferSource()
  source.buffer = audio
  source.connect(render.destination)
  source.start()
  const reference = await render.startRendering()
  signal.throwIfAborted()
  return infer({ sample: reference.getChannelData(0) })
}

export async function assessPronunciation(
  text: string,
  recordingUrl: string,
  reference: { current: { phrase: string; phones: string } | null },
  signal: AbortSignal,
): Promise<string> {
  const phrase = text.trim()
  if (!phrase || phrase.split(/\s+/).length > 12 || phrase.length > 120) {
    throw new Error('Chọn một câu tiếng Anh ngắn, tối đa 12 từ.')
  }
  const bytes = await (await fetch(recordingUrl, { signal })).arrayBuffer()
  const decoder = new OfflineAudioContext(1, 1, 16000)
  const recording = await decoder.decodeAudioData(bytes)
  signal.throwIfAborted()
  if (recording.duration > 12) throw new Error('Hãy thu lại một câu dưới 12 giây.')
  const learner = recording.getChannelData(0)
  if (!learner.some((value) => Math.abs(value) > 0.01))
    throw new Error('Bản thu quá nhỏ. Thử đưa micro gần hơn.')

  // Repeated attempts only need the learner's new recording. Keep one
  // reference transcription in the practice session, never the learner's PCM.
  const expected = reference.current?.phrase === phrase
    ? reference.current.phones
    : await referencePhones(phrase, signal)
  signal.throwIfAborted()
  if (expected) reference.current = { phrase, phones: expected }
  const actual = await infer({ sample: learner })
  return compare(expected, actual)
}

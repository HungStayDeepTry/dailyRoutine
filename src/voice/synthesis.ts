import recordings from '../lessons/recordings.json'
import { readAudio, saveAudio } from './audioCache'
import type { AudioSample } from './model.worker'
import { infer } from './models'

const recorded = new Map(Object.entries(recordings))
const version = 'kokoro-82m-v1-q8:af_heart:en-US:'
type Request = { signal: AbortSignal; background: boolean }
type Job = {
  text: string
  speed: number
  requests: Request[]
  result: Promise<AudioSample | undefined>
  finish: (audio?: AudioSample) => void
  fail: (error: unknown) => void
}

// Share one inference across repeated taps, preloading and different views.
// Disk hits never wait behind the worker. Only one uncached phrase runs at a
// time, with foreground playback ahead of any speculative work.
const jobs = new Map<string, Job>()
let busy = false

async function run() {
  if (busy) return
  busy = true
  try {
    while (jobs.size) {
      let next: [string, Job] | undefined
      for (const [key, job] of jobs) {
        const live = job.requests.filter((r) => !r.signal.aborted)
        if (!live.length) {
          jobs.delete(key)
          job.finish()
          continue
        }
        if (live.some((r) => !r.background)) {
          next = [key, job]
          break
        }
        next ??= [key, job]
      }
      if (!next) break
      const [key, job] = next
      try {
        job.finish(await infer({ text: job.text, speed: job.speed }))
      } catch (error) {
        job.fail(error)
      } finally {
        jobs.delete(key)
      }
    }
  } finally {
    busy = false
  }
}

function render(key: string, text: string, speed: number, request: Request) {
  const existing = jobs.get(key)
  if (existing) {
    existing.requests.push(request)
    return existing.result
  }
  let finish!: Job['finish']
  let fail!: Job['fail']
  const result = new Promise<AudioSample | undefined>((resolve, reject) => {
    finish = resolve
    fail = reject
  })
  jobs.set(key, { text, speed, result, finish, fail, requests: [request] })
  void run()
  return result
}

async function diskKey(key: string) {
  if (!globalThis.crypto?.subtle) return
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(version + key))
  return Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, '0')).join('')
}

// A saved phrase may already exist as a dictation recording. Decode it without
// opening the speakers. The lesson's main audio control streams its MP3 directly.
async function recording(file: string, signal: AbortSignal): Promise<AudioSample | undefined> {
  try {
    const response = await fetch(import.meta.env.BASE_URL + file, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(1800)]),
    })
    if (!response.ok) return
    const decoder = new OfflineAudioContext(1, 1, 24000)
    const audio = await decoder.decodeAudioData(await response.arrayBuffer())
    return { rate: audio.sampleRate, samples: audio.getChannelData(0) }
  } catch {
    return
  }
}

export class SpeechBank {
  private recent = new Map<string, AudioSample>()
  private privateAudio: boolean

  constructor(privateAudio: boolean) {
    this.privateAudio = privateAudio
  }

  clear() {
    this.recent.clear()
  }

  async load(text: string, speed: number, signal: AbortSignal, background = false, cachedOnly = false) {
    const key = speed + ':' + text
    const previous = this.recent.get(key)
    if (previous) {
      this.recent.delete(key)
      this.recent.set(key, previous)
      return previous
    }
    const file = speed === 1 && recorded.get(text)
    const hash = this.privateAudio || file ? undefined : await diskKey(key).catch(() => undefined)
    let audio = file ? await recording(file, signal) : hash ? await readAudio(hash) : undefined
    if (signal.aborted) return
    if (!audio) {
      if (cachedOnly) return
      audio = this.recent.get(key) ?? await render(key, text, speed, { signal, background })
      if (!audio) return
      if (hash && !this.recent.has(key)) void saveAudio(hash, audio)
    }
    if (signal.aborted) return
    this.recent.set(key, audio)
    if (this.recent.size > (this.privateAudio ? 5 : 12))
      this.recent.delete(this.recent.keys().next().value!)
    return audio
  }
}

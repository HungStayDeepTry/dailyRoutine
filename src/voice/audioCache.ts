import type { AudioSample } from './model.worker'

const limit = 100 * 1024 * 1024
// Clip keys are strings. The numeric key stores the total PCM bytes and
// has no timestamp, so it never appears in the eviction index.
const totalKey = 0
type Clip = { pcm: Int16Array; rate: number }
let connection: Promise<IDBDatabase> | undefined

function openCache() {
  return (connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('daily-english-audio', 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('clips')
      request.result.createObjectStore('usage').createIndex('recent', 'at')
    }
    request.onerror = request.onblocked = () => reject()
    request.onsuccess = () => {
      const db = request.result
      db.onclose = db.onversionchange = () => {
        db.close()
        connection = undefined
      }
      resolve(db)
    }
  }))
}

// Keep data, access times and the size counter atomic across tabs. Reading a
// clip only updates its small metadata record, never the audio itself.
async function access(
  run: (clips: IDBObjectStore, usage: IDBObjectStore, hit: (clip: Clip) => void) => void,
) {
  try {
    const db = await openCache()
    return await new Promise<Clip | undefined>((resolve) => {
      const tx = db.transaction(['clips', 'usage'], 'readwrite')
      tx.oncomplete = tx.onabort = () => resolve(undefined)
      run(tx.objectStore('clips'), tx.objectStore('usage'), resolve)
    })
  } catch {
    // Storage can be unavailable in private browsing. Synthesis still works.
    return undefined
  }
}

export async function readAudio(key: string): Promise<AudioSample | undefined> {
  const lookup = access((clips, usage, hit) => {
    const request = clips.get(key)
    request.onsuccess = () => {
      const clip: Clip | undefined = request.result
      if (!clip?.pcm.length || !clip.rate) return
      hit(clip)
      usage.put({ at: Date.now(), bytes: clip.pcm.byteLength }, key)
    }
  })
  // A locked or stalled database should never hold up a live play request.
  const timeout = new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 120))
  const clip = await Promise.race([lookup, timeout])
  if (!clip) return
  const samples = new Float32Array(clip.pcm.length)
  for (let i = 0; i < samples.length; i++) samples[i] = clip.pcm[i] / 32768
  return { samples, rate: clip.rate }
}

export async function saveAudio(key: string, { samples, rate }: AudioSample): Promise<void> {
  if (!samples.length || samples.length * 2 > limit) return
  const pcm = new Int16Array(samples.length)
  for (let i = 0; i < pcm.length; i++) {
    pcm[i] = Math.min(32767, Math.max(-32768, Math.round(samples[i] * 32768)))
  }
  await access((clips, usage) => {
    const previous = usage.get(key)
    const total = usage.get(totalKey)
    total.onsuccess = () => {
      let bytes = (total.result ?? 0) - (previous.result?.bytes ?? 0) + pcm.byteLength
      const store = () => {
        clips.put({ pcm, rate }, key)
        usage.put({ at: Date.now(), bytes: pcm.byteLength }, key)
        usage.put(bytes, totalKey)
      }
      if (bytes <= limit) return store()

      // Exclude the entry being replaced. Its bytes have already been removed.
      usage.delete(key)
      const oldest = usage.index('recent').openCursor()
      oldest.onsuccess = () => {
        const cursor = oldest.result
        if (!cursor) return usage.transaction.abort()
        bytes -= cursor.value.bytes
        clips.delete(cursor.primaryKey)
        cursor.delete()
        if (bytes <= limit) store()
        else cursor.continue()
      }
    }
  })
}

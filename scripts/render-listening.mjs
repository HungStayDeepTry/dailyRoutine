// Run with Node 24 and ffmpeg after editing the curriculum. The site serves
// only the selected MP3. No model download or encoder is needed for playback.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { KokoroTTS } from 'kokoro-js'
import { topics, material } from '../src/lessons/curriculum.ts'

const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {
  device: 'cpu',
  dtype: 'q8',
})
const clips = {}
function encode(folder, name, text, samples) {
  const hash = createHash('sha256').update(text).digest('hex').slice(0, 10)
  const path = folder + '/' + name + '-' + hash + '.mp3'
  mkdirSync(new URL('../public/' + folder, import.meta.url), { recursive: true })
  execFileSync(process.env.FFMPEG || 'ffmpeg', [
    '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', '24000', '-ac', '1', '-i', 'pipe:0',
    '-codec:a', 'libmp3lame', '-b:a', '80k', fileURLToPath(new URL('../public/' + path, import.meta.url)),
  ], { input: samples })
  clips[text] = path
}

for (const topic of topics) {
  for (const level of ['Beginner', 'Intermediate', 'Advanced']) {
    const name = topic.id + '-' + level.toLowerCase()
    const { audio } = material(topic.id, level)
    const parts = []
    for (const sentence of audio.split(/(?<=[.!?])\s+/)) {
      const clip = await tts.generate(sentence, { voice: 'af_heart', speed: 1 })
      if (clip.sampling_rate !== 24000) throw new Error('Unexpected sample rate')
      // Retain soft consonants, but trim long padding between separate calls.
      const loud = (v) => Math.abs(v) > 0.004
      const first = clip.audio.findIndex(loud)
      if (first === -1) throw new Error('Silent clip for ' + sentence)
      const pcm = clip.audio.subarray(Math.max(0, first - 1920), clip.audio.findLastIndex(loud) + 4800)
      const samples = Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength)
      if (sentence.split(/\s+/).length > 2) {
        encode('dictation', name + '-' + (parts.length + 1), sentence, samples)
      }
      parts.push(samples)
    }
    encode('listening', name, audio, Buffer.concat(parts))
    console.log(name)
  }
}
writeFileSync(new URL('../src/lessons/recordings.json', import.meta.url), JSON.stringify(clips, null, 2) + '\n')

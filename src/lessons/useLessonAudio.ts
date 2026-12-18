import { useCallback, useEffect, useRef, useState } from 'react'
import type { useVoice } from '../voice'
import recordings from './recordings.json'

export type LessonPlayer = Pick<
  ReturnType<typeof useVoice>,
  'playing' | 'speaking' | 'cancel' | 'speak' | 'preload'
>

const files = new Map(Object.entries(recordings))

export function useLessonAudio(
  player: LessonPlayer,
  voice: 'heart' | 'device' | undefined,
  speed: number,
) {
  const [current, setCurrent] = useState('')
  const [state, setState] = useState<'idle' | 'waiting' | 'playing'>('idle')
  const prepared = useRef<{ text: string; clip: HTMLAudioElement } | null>(null)
  const stopClip = useRef<(() => void) | null>(null)
  const { cancel: stopVoice, preload } = player
  const cancel = useCallback(() => {
    stopClip.current?.()
    stopVoice()
  }, [stopVoice])
  useEffect(() => cancel, [cancel])

  // Keep a single recording ready. Changed text and AI exercises never use
  // the previous question's audio, even when they share a topic and level.
  const prepare = useCallback(
    (text: string) => {
      if (voice === 'device') return
      const file = files.get(text)
      if (!file) return preload([text], true)
      const clip = new Audio(import.meta.env.BASE_URL + file)
      clip.preload = 'auto'
      prepared.current = { text, clip }
      return () => {
        prepared.current = null
        stopClip.current?.()
        clip.removeAttribute('src')
        clip.load()
      }
    },
    [voice, preload],
  )

  function speak(text: string) {
    cancel()
    setCurrent(text)
    const entry = prepared.current
    if (!entry || entry.text !== text || entry.clip.error) return player.speak(text)

    const { clip } = entry
    setState('waiting')
    const stop = () => {
      if (stopClip.current !== stop) return
      stopClip.current = null
      window.clearTimeout(timer)
      clip.onplaying = clip.onended = clip.onerror = clip.onpause = null
      clip.pause()
      setState('idle')
    }
    const fallback = () => {
      if (stopClip.current !== stop) return
      stop()
      player.speak(text)
    }
    const timer = window.setTimeout(fallback, 5000)
    stopClip.current = stop
    clip.onplaying = () => {
      window.clearTimeout(timer)
      setState('playing')
    }
    clip.onended = stop
    clip.onpause = () => {
      if (clip.paused) stop()
    }
    clip.onerror = fallback
    clip.currentTime = 0
    clip.playbackRate = speed
    void clip.play().catch(fallback)
  }

  const playing = state === 'playing' || player.playing
  const busy = state !== 'idle' || player.speaking
  return {
    prepare,
    speak,
    cancel,
    busy,
    preparing: busy && !playing ? current : '',
    playing: playing ? current : '',
  }
}

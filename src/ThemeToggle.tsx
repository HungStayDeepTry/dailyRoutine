import { Moon, Sun } from 'lucide-react'
import { useEffect, useLayoutEffect, useState } from 'react'

// This is a device preference. Keep it separate from the user's synced notebook.
const key = 'daily-english.theme'

export function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark')

  useEffect(() => {
    const system = window.matchMedia('(prefers-color-scheme: dark)')
    function refresh() {
      try {
        const saved = localStorage.getItem(key)
        setDark(saved === 'dark' || (saved !== 'light' && system.matches))
      } catch {
        // Private browsers can block storage. Keep the current selection in memory.
      }
    }
    function onStorage(event: StorageEvent) {
      if (event.key === key || event.key === null) refresh()
    }
    system.addEventListener('change', refresh)
    window.addEventListener('storage', onStorage)
    return () => {
      system.removeEventListener('change', refresh)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (meta) meta.content = dark ? '#0b1418' : '#f7f8f4'
  }, [dark])

  function toggle() {
    setDark(!dark)
    try {
      localStorage.setItem(key, dark ? 'light' : 'dark')
    } catch {
      // The toggle remains usable even without persistence.
    }

    const stage = document.getElementById('stage')
    if (stage) {
      stage.classList.remove('puff')
      void stage.offsetWidth // Restart even when the previous animation is still running.
      stage.classList.add('puff')
    }
  }

  return (
    <button
      type="button"
      className="icon theme-toggle"
      role="switch"
      aria-label="Chế độ tối"
      aria-checked={dark}
      title={dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
      onClick={toggle}
    >
      {dark ? <Sun aria-hidden size={20} /> : <Moon aria-hidden size={19} />}
    </button>
  )
}

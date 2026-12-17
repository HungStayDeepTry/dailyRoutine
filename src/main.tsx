import { createRoot } from 'react-dom/client'
import '@fontsource-variable/manrope'
import './style.css'
import { App } from './App'
import { initializeAccount, onPages } from './store'

async function start() {
  const root = createRoot(document.getElementById('root')!)
  if (onPages) {
    const slow = window.setTimeout(() => {
      root.render(
        <main className="wrap page" role="status">
          Đang mở hồ sơ học tập…
        </main>,
      )
    }, 350)
    try {
      await initializeAccount()
    } finally {
      window.clearTimeout(slow)
    }
  }
  root.render(<App />)
}
void start()

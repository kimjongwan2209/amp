import { loadCatalog } from './audio/models/catalog'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import './app/base.css'
import './shared/ui/knob/knob.css'
import './features/amp/amp.css'
import './features/player/player.css'
import './app/responsive.css'

const root = createRoot(document.getElementById('root')!)
async function start() {
  root.render(<main role="status">앰프를 준비하고 있습니다…</main>)
  try {
    await loadCatalog()
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  } catch {
    root.render(
      <main role="alert">
        앰프 모델을 불러오지 못했습니다.{' '}
        <button className="outline" onClick={start}>
          다시 시도
        </button>
      </main>,
    )
  }
}
void start()

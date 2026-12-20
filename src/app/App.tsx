import { useWavExport } from '../features/export/useWavExport'
import { useEffect, useState } from 'react'
import { AudioEngine } from '../audio/web/AudioEngine'
import { AmpPanel } from '../features/amp/AmpPanel'
import { SignalRack } from '../features/rack/SignalRack'
import { useAmp } from '../features/amp/useAmp'
import { Player } from '../features/player/Player'
import { usePlayer } from '../features/player/usePlayer'
import { InputDialog } from '../features/input/InputDialog'
import { useGuitarInput } from '../features/input/useGuitarInput'
import { Icon } from '../shared/ui/Icon'
import { StatusBar } from './StatusBar'
import { HelpDialog } from './HelpDialog'

export function App() {
  const amp = useAmp()
  const [engine] = useState(() => new AudioEngine(amp.settings))
  const player = usePlayer(engine)
  const exporter = useWavExport(player.setStatus)
  const input = useGuitarInput(engine)
  const [dialog, setDialog] = useState<'help' | 'input' | null>(null)
  const close = () => setDialog(null)
  const live = !!input.deviceName
  useEffect(() => {
    engine.configure(amp.settings)
  }, [engine, amp.settings])
  useEffect(() => () => engine.close(), [engine])
  useEffect(() => {
    engine.onError = () => {
      player.pause()
      input.disconnect()
      player.setStatus('오디오 처리 오류 · 다시 재생하세요.')
    }
  }, [engine, player, input])
  function connect() {
    if (live) {
      input.disconnect()
      return
    }
    if (!player.busy) {
      player.pause()
      setDialog('input')
    }
  }
  return (
    <>
      <header>
        <div className="top">
          <div className="brand">
            <svg width="36" height="32" viewBox="0 0 36 32" fill="currentColor" aria-hidden="true">
              <path d="M0 17 6 7h5L0 26zm7 9L19 5h5L12 26zm9 0 12-21h5L21 26zm9 0L36 7v9l-6 10z" />
            </svg>
            the amp 0918
          </div>
          <button
            id="connect"
            className={'outline' + (live ? ' active' : '')}
            onClick={connect}
            disabled={player.busy}
          >
            <Icon name="plug" />
            <span>{live ? '연결 해제' : '기타 연결'}</span>
          </button>
          <button
            id="help"
            aria-label="사용 방법"
            title="사용 방법"
            onClick={() => setDialog('help')}
          >
            <Icon name="help" />
          </button>
        </div>
      </header>
      <main>
        <AmpPanel amp={amp} onConnect={connect} />
        <SignalRack amp={amp} engine={engine} running={live || player.playing} />
        <section className="player" aria-label="기타 트랙">
          {live ? (
            <div id="live">
              <Icon name="wave" />
              <div>
                <strong>기타 입력 중</strong>
                <span>{input.deviceName}</span>
              </div>
              <button id="stop" className="outline" onClick={input.disconnect}>
                연결 해제
              </button>
            </div>
          ) : (
            <Player player={player} settings={amp.settings} exporter={exporter} />
          )}
        </section>
        <StatusBar
          mode={amp.settings.mode}
          setMode={amp.setMode}
          engine={engine}
          status={live ? '실시간 모니터링' : player.status}
        />
      </main>
      {dialog === 'help' && <HelpDialog onClose={close} />}
      {dialog === 'input' && (
        <InputDialog mode={amp.settings.mode} setMode={amp.setMode} input={input} onClose={close} />
      )}
    </>
  )
}

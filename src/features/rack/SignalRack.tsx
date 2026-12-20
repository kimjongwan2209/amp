import { useMemo, useState } from 'react'
import type { AmpControls } from '../amp/useAmp'
import type { AudioEngine } from '../../audio/web/AudioEngine'
import { presets } from '../../audio/models'
import { ToneCurve } from '../../audio/dsp/ToneStack'
import { Icon } from '../../shared/ui/Icon'
import { defaultCabinet } from './impulses'
import { CabinetSection } from './CabinetSection'
import { InputSection } from './InputSection'
import './rack.css'

interface Props {
  amp: AmpControls
  engine: AudioEngine
  running: boolean
}
export function SignalRack({ amp, engine, running }: Props) {
  const [open, setOpen] = useState('')
  const toggle = (id: string) => () => setOpen((current) => (current === id ? '' : id))
  const { knobs, model, enabled, inputDb = 0, cabinet = defaultCabinet } = amp.settings
  const preset = presets[model]
  const { bass, middle, treble } = knobs
  const response = useMemo(() => {
    const curve = new ToneCurve(preset.id, { bass, middle, treble })
    const points = Array.from({ length: 101 }, (_, i) => {
      const gain = curve.db(40 * 400 ** (i / 100))
      return i * 3 + ',' + Math.max(1, Math.min(79, 40 - gain * 2))
    })
    return points.join(' ')
  }, [preset.id, bass, middle, treble])
  return (
    <section className="signal-rack" aria-label="신호 경로">
      <InputSection
        engine={engine}
        running={running}
        trim={inputDb}
        setTrim={amp.setInputDb}
        open={open === 'input'}
        toggle={toggle('input')}
      />
      <button
        className="rack-tab"
        aria-expanded={open === 'tone'}
        aria-controls="rack-tone"
        onClick={toggle('tone')}
      >
        <span>TONE STACK</span>
        <svg viewBox="0 0 300 80" className="rack-mini" aria-hidden="true">
          <polyline points={response} />
        </svg>
        <strong>
          {bass} / {middle} / {treble}
        </strong>
        <Icon name="down" />
      </button>
      <div hidden={open !== 'tone'} className="rack-body" id="rack-tone">
        <div className="rack-row">
          <div className="rack-plot">
            <svg
              viewBox="0 0 300 80"
              aria-label="기준 대비 주파수 응답, ±20 dB"
              role="img"
              preserveAspectRatio="none"
            >
              <path d="M0 20H300 M0 40H300 M0 60H300 M75 0V80 M150 0V80 M225 0V80" />
              <polyline points={response} />
            </svg>
            <div>
              <span>40 Hz</span>
              <span>800 Hz</span>
              <span>16 kHz</span>
            </div>
          </div>
          <div>
            <b>{preset.name}</b>
            <p>
              앰프의 BASS · MIDDLE · TREBLE 노브로 조절하세요.
              <br />각 노브가 50일 때를 기준으로 한 응답입니다. 표시 범위 ±20 dB
            </p>
          </div>
          <button
            className="outline"
            onClick={() => {
              for (const key of ['bass', 'middle', 'treble'] as const) amp.setKnob(key, 50)
            }}
          >
            톤 초기화
          </button>
        </div>
      </div>
      <CabinetSection
        settings={cabinet}
        update={amp.setCabinet}
        open={open === 'cab'}
        toggle={toggle('cab')}
      />
      {!enabled && open && (
        <div className="rack-note">원음 모드입니다. 앰프를 켜면 설정이 적용됩니다.</div>
      )}
    </section>
  )
}

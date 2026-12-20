import { useRef, useState } from 'react'
import { presets, modelErrors } from '../../audio/models'
import { PARAMETERS } from '../../audio/types'
import { useOutsidePress } from '../../shared/hooks/useOutsidePress'
import { Icon } from '../../shared/ui/Icon'
import { Knob } from '../../shared/ui/knob/Knob'
import type { AmpControls } from './useAmp'

function ModelPicker({ model, select }: { model: number; select: (index: number) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useOutsidePress(ref, open, () => setOpen(false))
  return (
    <>
      <div
        className="picker"
        ref={ref}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false)
        }}
      >
        <button
          id="current"
          title={presets[model].name}
          aria-expanded={open}
          aria-controls="menu"
          onClick={() => setOpen(!open)}
        >
          <Icon name="amp" />
          <span>{presets[model].name}</span>
          <Icon name="down" />
        </button>
        <div id="menu" hidden={!open}>
          {presets.map((p, i) => (
            <button
              key={p.id}
              aria-pressed={i === model}
              onClick={() => {
                select(i)
                setOpen(false)
              }}
            >
              {p.name}
              <span>{p.detail}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="step">
        <button id="prev" onClick={() => select(model - 1)} aria-label="이전 앰프">
          <Icon name="left" />
        </button>
        <button id="next" onClick={() => select(model + 1)} aria-label="다음 앰프">
          <Icon name="right" />
        </button>
      </div>
    </>
  )
}
export function AmpPanel({ amp, onConnect }: { amp: AmpControls; onConnect: () => void }) {
  const {
    settings: { model, enabled, knobs },
    select,
    reset,
    enable,
    setKnob,
  } = amp
  return (
    <>
      {modelErrors.map((error) => (
        <p role="alert" key={error}>
          모델을 불러오지 못했습니다. {error}
        </p>
      ))}
      <section className="bar" aria-label="앰프 설정">
        <ModelPicker model={model} select={select} />
        <button id="reset" title="노브 초기화" aria-label="노브 초기화" onClick={reset}>
          <Icon name="reset" />
          <span>초기화</span>
        </button>
        <div className="compare">
          <button id="dry" aria-pressed={!enabled} onClick={() => enable(false)}>
            원음
          </button>
          <button id="wet" aria-pressed={enabled} onClick={() => enable(true)}>
            앰프
          </button>
        </div>
      </section>
      <section className="amp" aria-label="앰프 컨트롤">
        <div className="case">
          <div className="grille">
            <div className="script">
        
              {/* <svg viewBox="0 0 280 30">
                <path fill="currentColor" d="M3 27Q76 6 269 2L278 7Q101 11 3 27Z" />
              </svg> */}
            </div>
          </div>
          <div className="panel">
            <button className="control socket" aria-label="기타 입력 설정" onClick={onConnect}>
              <b>INPUT</b>
              <div className="jack" />
            </button>
            {PARAMETERS.map((name) => (
              <Knob
                key={name}
                label={name.toUpperCase()}
                value={knobs[name]}
                onChange={(value) => setKnob(name, value)}
              />
            ))}
            <button
              className="control"
              id="power"
              aria-pressed={enabled}
              onClick={() => enable(!enabled)}
              aria-label="앰프 전원"
            >
              <b>POWER</b>
              <div className="jewel" />
            </button>
          </div>
          {['tl', 'tr', 'bl', 'br'].map((pos) => (
            <div key={pos} className={'corner ' + pos} />
          ))}
        </div>
      </section>
    </>
  )
}

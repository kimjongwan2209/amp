import { useRef, useState } from 'react'
import type { CabinetSettings } from '../../audio/types'
import { Icon } from '../../shared/ui/Icon'
import { readImpulse, speakers } from './impulses'
import { Range } from './Range'

interface Props {
  settings: CabinetSettings
  update: (settings: Partial<CabinetSettings>) => void
  open: boolean
  toggle: () => void
}
export function CabinetSection({ settings, update, open, toggle }: Props) {
  const { enabled, impulse, lowCut, highCut, levelDb } = settings
  const [custom, setCustom] = useState<CabinetSettings['impulse']>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const choices = custom ? [...speakers, custom] : speakers
  async function load(selected: File) {
    setBusy(true)
    setError('')
    try {
      const next = await readImpulse(selected)
      setCustom(next)
      update({ impulse: next, enabled: true })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'IR을 읽을 수 없습니다.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <button className="rack-tab" aria-expanded={open} aria-controls="rack-cab" onClick={toggle}>
        <span>CABINET IR</span>
        <strong title={impulse.name}>{enabled ? impulse.name : 'OFF'}</strong>
        <Icon name="down" />
      </button>
      <div hidden={!open} className="rack-body" id="rack-cab">
        <div className="rack-row">
          <button
            className="outline rack-switch"
            disabled={busy}
            aria-label="캐비닛 전원"
            aria-pressed={enabled}
            onClick={() => update({ enabled: !enabled })}
          >
            {enabled ? 'ON' : 'OFF'}
          </button>
          <select
            aria-label="캐비닛 IR"
            disabled={busy}
            value={impulse.id}
            onChange={(e) => {
              const next = choices.find((c) => c.id === e.currentTarget.value)
              if (next) update({ impulse: next, enabled: true })
              setError('')
            }}
          >
            {choices.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c === custom ? '' : ' · 합성'}
              </option>
            ))}
          </select>
          {open && (
            <input
              ref={file}
              type="file"
              aria-label="IR 파일"
              hidden
              accept=".wav,audio/wav"
              onChange={(e) => {
                const selected = e.currentTarget.files?.[0]
                e.currentTarget.value = ''
                if (selected) void load(selected)
              }}
            />
          )}
          <button disabled={busy} className="outline" onClick={() => file.current?.click()}>
            <Icon name="folder" />
            {busy ? '읽는 중…' : 'WAV IR'}
          </button>
          <Range
            label="Low Cut"
            unit="Hz"
            min={30}
            max={250}
            step={5}
            value={lowCut}
            onChange={(value) => update({ lowCut: value })}
          />
          <Range
            label="High Cut"
            unit="Hz"
            min={2500}
            max={16000}
            step={100}
            value={highCut}
            onChange={(value) => update({ highCut: value })}
          />
          <Range
            label="Cab Level"
            unit="dB"
            min={-24}
            max={12}
            step={0.5}
            value={levelDb}
            onChange={(value) => update({ levelDb: value })}
          />
        </div>
        {error ? (
          <p role="alert">{error}</p>
        ) : (
          <p>
            WAV 최대 4 MB · 2초 이내 · 첫 채널의 앞 무음을 제외하고 최대 93 ms를 사용합니다. IR을
            선택하면 캐비닛이 켜집니다.
          </p>
        )}
      </div>
    </>
  )
}

import { useEffect, useRef, useState } from 'react'
import type { AudioEngine } from '../../audio/web/AudioEngine'
import { Calibration, clipped, db, targetDb } from './calibration'
import { Range } from './Range'
import { Icon } from '../../shared/ui/Icon'

interface Props {
  engine: AudioEngine
  running: boolean
  trim: number
  setTrim: (value: number) => void
  open: boolean
  toggle: () => void
}
const silent = { peak: 0, rms: 0 }
const format = (v: number) => (v > 0.00001 ? db(v).toFixed(1) : '−∞')

export function InputSection({ engine, running, trim, setTrim, open, toggle }: Props) {
  const [level, setLevel] = useState(silent)
  const [clip, setClip] = useState(false)
  const [message, setMessage] = useState('')
  const [seconds, setSeconds] = useState(0)
  const capture = useRef<Calibration | null>(null)
  useEffect(() => {
    if (!running) {
      setLevel(silent)
      setClip(false)
      if (capture.current) {
        capture.current = null
        setSeconds(0)
        setMessage('입력이 중단되어 측정을 취소했습니다.')
      }
      return
    }
    let lastClip = -Infinity
    return engine.subscribeInput((reading) => {
      setLevel(reading)
      if (clipped(reading.peak)) lastClip = performance.now()
      setClip(performance.now() - lastClip < 1000)
      if (!capture.current) return
      const remaining = capture.current.add(reading)
      setSeconds(Math.ceil(remaining))
      if (remaining > 0) return
      const result = capture.current.result()
      capture.current = null
      if (result.trim !== undefined) setTrim(result.trim)
      setMessage(result.message)
    })
  }, [engine, running, setTrim])
  function measure() {
    if (!running) {
      setMessage('기타를 연결하거나 트랙 재생을 시작하세요.')
      return
    }
    capture.current = seconds ? null : new Calibration()
    setSeconds(seconds ? 0 : 4)
    setMessage('')
  }
  function manual(value: number) {
    setTrim(value)
    setMessage('')
  }
  const width = (v: number) => Math.max(0, Math.min(100, 100 + (db(v) * 100) / 60)) + '%'
  return (
    <>
      <button className="rack-tab" aria-expanded={open} aria-controls="rack-input" onClick={toggle}>
        <span>INPUT</span>
        <span className="rack-meter" aria-hidden="true">
          <i style={{ width: width(level.rms) }} />
          <b style={{ left: width(level.peak) }} />
        </span>
        <strong className={clip ? 'rack-clip' : ''}>
          {clip ? 'CLIP' : seconds ? seconds + ' s' : trim.toFixed(1) + ' dB'}
        </strong>
        <Icon name="down" />
      </button>
      <div hidden={!open} className="rack-body" id="rack-input">
        <div className="rack-row">
          <div className="rack-values">
            <span>
              PEAK <b>{format(level.peak)}</b>
            </span>
            <span>
              RMS <b>{format(level.rms)}</b>
            </span>{' '}
            dBFS
          </div>
          <Range
            label="Input Trim"
            unit="dB"
            min={-24}
            max={24}
            step={0.1}
            value={trim}
            disabled={!!seconds}
            onChange={manual}
          />
          <button className="outline" disabled={!!seconds} onClick={() => manual(0)}>
            0 dB
          </button>
          <button className="outline rack-action" onClick={measure}>
            {seconds ? '측정 취소' : '자동 보정'}
          </button>
        </div>
        <p role="status">
          {seconds
            ? '강한 코드와 평소 피킹을 번갈아 연주하세요. ' + seconds + '초 남음'
            : message || '보정 전 입력을 4초간 측정해 피크를 ' + targetDb + ' dBFS에 맞춥니다.'}
        </p>
      </div>
    </>
  )
}

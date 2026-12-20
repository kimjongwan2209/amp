import { useRef } from 'react'
import type { AudioEngine } from '../audio/web/AudioEngine'
import type { ChannelMode } from '../audio/types'
import { useFrame } from '../shared/hooks/useFrame'

interface Props {
  engine: AudioEngine
  status: string
  mode: ChannelMode
  setMode: (next: ChannelMode) => void
}

export function StatusBar({ engine, status, mode, setMode }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const levels = useRef(new Float32Array(512))
  const peaks = useRef([0, 0])
  const stereo = mode === 'stereo'
  useFrame(() => {
    const out = canvas.current!.getContext('2d')!
    const rows = stereo ? 2 : 1
    out.clearRect(0, 0, 116, 18)
    for (let ch = 0; ch < rows; ch++) {
      const meter = engine.meters?.[ch]
      let peak = peaks.current[ch] * 0.91
      if (meter) {
        meter.getFloatTimeDomainData(levels.current)
        for (const v of levels.current) peak = Math.max(peak, Math.abs(v))
      }
      peaks.current[ch] = peak
      const count = 20 + Math.log10(peak) * 10
      for (let i = 0; i < 20; i++) {
        out.fillStyle =
          i < count ? (i > 18 ? '#ff4d35' : i > 15 ? '#ffb35a' : '#85cca6') : '#ffffff22'
        out.fillRect(i * 6, stereo ? ch * 10 + 1 : 4, 4, stereo ? 6 : 10)
      }
    }
    if (!stereo) peaks.current[1] = 0
  })
  return (
    <footer>
      <span className="dot" />
      <span id="status" role="status">
        {status}
      </span>
      <div className="meter">
        {stereo ? (
          <span className="channelLabels">
            L<br />R
          </span>
        ) : (
          'OUT'
        )}
        <canvas ref={canvas} width="116" height="18" />
      </div>
      <span className="rate">44.1 kHz</span>
      <div className="modeSwitch" role="group" aria-label="출력 채널">
        {(['mono', 'stereo'] as const).map((value) => (
          <button key={value} aria-pressed={mode === value} onClick={() => setMode(value)}>
            {value.toUpperCase()}
          </button>
        ))}
      </div>
    </footer>
  )
}

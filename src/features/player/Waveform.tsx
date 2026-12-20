import { useLayoutEffect, useRef } from 'react'
import { useFrame } from '../../shared/hooks/useFrame'
import { clock, measurePeaks, paintWaveform } from './waveformUtils'
import { SAMPLE_RATE } from '../../audio/types'
import type { PlayerState } from './usePlayer'

export function Waveform({ track, transport, playing, seek }: PlayerState) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const slider = useRef<HTMLInputElement>(null)
  const time = useRef<HTMLSpanElement>(null)
  const peaks = useRef<Float32Array>(new Float32Array())
  const length = track ? track.pcm.length / SAMPLE_RATE : 0
  function paint() {
    if (!canvas.current || !length) return
    const t = transport.position()
    paintWaveform(canvas.current, peaks.current, t / length)
    if (time.current!.textContent !== clock(t)) time.current!.textContent = clock(t)
    slider.current!.value = String(t)
  }
  useLayoutEffect(() => {
    if (!track) return
    const el = canvas.current!
    const observer = new ResizeObserver(() => {
      el.width = el.clientWidth * devicePixelRatio
      el.height = el.clientHeight * devicePixelRatio
      peaks.current = measurePeaks(track.pcm, el.clientWidth, el.clientHeight, track.right)
      paint()
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [track, transport])
  useLayoutEffect(() => {
    paint()
  })
  useFrame(paint, playing)
  return (
    <>
      <div className="wave">
        <canvas ref={canvas} />
        <input
          ref={slider}
          type="range"
          disabled={!length}
          id="position"
          min={0}
          step=".01"
          max={length}
          defaultValue={0}
          onChange={(e) => {
            seek(e.target.valueAsNumber)
            paint()
          }}
          aria-label="재생 위치"
        />
      </div>
      <div className="times">
        <span ref={time} id="time">
          0:00
        </span>{' '}
        / <span id="duration">{clock(length)}</span>
      </div>
    </>
  )
}

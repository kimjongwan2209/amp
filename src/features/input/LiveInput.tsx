import { useEffect, useState } from 'react'
import type { ChannelMode } from '../../audio/types'
import type { LiveSession } from './useGuitarInput'
import { latencyReport } from './latency'
import './live.css'

function useSignal({ meters, track }: LiveSession) {
  const [status, setStatus] = useState({
    peaks: [0, 0],
    active: [false, false],
    muted: false,
    waiting: true,
  })
  useEffect(() => {
    const samples = new Float32Array(meters[0].fftSize)
    // Hold a pluck long enough to read the channel indication between notes.
    const last = [-Infinity, -Infinity]
    const started = performance.now()
    const timer = window.setInterval(() => {
      const now = performance.now()
      const peaks = meters.map((meter, i) => {
        meter.getFloatTimeDomainData(samples)
        let peak = 0
        for (const x of samples) peak = Math.max(peak, Math.abs(x))
        if (peak > 0.001) last[i] = now
        return peak
      })
      setStatus({
        peaks,
        muted: track.muted,
        waiting: now - started < 2000,
        active: last.map((time) => now - time < 1800),
      })
    }, 45)
    return () => window.clearInterval(timer)
  }, [meters, track])
  return status
}

interface Props {
  session: LiveSession
  disconnect: () => void
  setMode: (mode: ChannelMode) => void
}
function LatencyInfo({ context, track }: Pick<LiveSession, 'context' | 'track'>) {
  const [stats, setStats] = useState(() => latencyReport(context, track))
  useEffect(() => {
    const id = window.setInterval(() => setStats(latencyReport(context, track)), 1000)
    return () => window.clearInterval(id)
  }, [context, track])
  return (
    <div className="latency-info">
      <b>저지연 모드</b>
      <span>입력 {stats.capture}</span>
      <span>버퍼 {stats.buffer}</span>
      <span>출력 {stats.output}</span>
      <small>브라우저 보고값 · 실제 왕복 지연은 장치에 따라 다릅니다.</small>
    </div>
  )
}

export function LiveInput({ session, disconnect, setMode }: Props) {
  const { channel, meters, route, track } = session
  const { peaks, muted, waiting, active } = useSignal(session)
  const present = channel === -1 ? active.some(Boolean) : active[channel]
  const other = active.findIndex(Boolean)
  const hint = muted
    ? '장치가 음소거되었습니다. 운영체제의 마이크 설정을 확인하세요.'
    : present
      ? '입력 신호 감지 · 소리가 안 들리면 출력 장치와 MASTER를 확인하세요.'
      : other !== -1
        ? 'CH ' + (other + 1) + '에 신호가 있습니다. 아래 채널을 선택하세요.'
        : waiting
          ? '기타를 연주해 입력 신호를 확인하세요.'
          : '신호 대기 중 · 입력 장치와 Hi-Z 단자, 인터페이스 게인을 확인하세요.'
  return (
    <div id="live">
      <div className="live-info">
        <strong>
          {track.label || '오디오 입력'} ·{' '}
          {meters.length === 1 ? '모노 입력' : channel === -1 ? 'CH 1 + 2' : 'CH ' + (channel + 1)}
        </strong>
        <span id="input-hint" role="status">
          {hint}
        </span>
      </div>
      <button id="stop" className="outline" onClick={disconnect}>
        연결 해제
      </button>
      <div className="live-channels" role="group" aria-label="입력 채널 전환">
        {meters.map((_, i) => (
          <button
            key={i}
            aria-label={'CH ' + (i + 1)}
            aria-pressed={channel === i}
            onClick={() => route(i)}
          >
            CH {i + 1}
            <span className="live-meter" aria-hidden="true">
              <i
                style={{
                  width: Math.min(100, Math.max(0, 100 + (Math.log10(peaks[i]) * 100) / 3)) + '%',
                }}
              />
            </span>
          </button>
        ))}
        {meters.length === 2 && (
          <button
            aria-pressed={channel === -1}
            onClick={() => {
              route(-1)
              setMode('stereo')
            }}
          >
            1 + 2
          </button>
        )}
      </div>
      <LatencyInfo context={session.context} track={track} />
    </div>
  )
}

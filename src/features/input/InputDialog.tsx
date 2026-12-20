import { useEffect, useState, useRef } from 'react'
import { Dialog } from '../../shared/ui/Dialog'
import type { ChannelMode } from '../../audio/types'
import { inputError } from './devices'
import type { GuitarInput } from './useGuitarInput'
interface Props {
  input: GuitarInput
  onClose: () => void
  mode: ChannelMode
  setMode: (mode: ChannelMode) => void
}
export function InputDialog({ input, onClose, mode, setMode }: Props) {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
  const [device, setDevice] = useState('')
  const [channel, setChannel] = useState(mode === 'stereo' ? -1 : 0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const request = useRef<AbortController>(null)
  useEffect(() => () => request.current?.abort(), [])
  async function listen(refresh = false) {
    const controller = (request.current = new AbortController())
    setBusy(true)
    setError('')
    try {
      if (refresh || !devices.length) {
        const available = await input.listDevices()
        controller.signal.throwIfAborted()
        setDevices(available)
        setDevice(available.find((d) => d.deviceId === device)?.deviceId ?? available[0].deviceId)
      } else {
        await input.connect(device, channel, controller.signal)
        if (channel === -1) setMode('stereo')
        onClose()
      }
    } catch (e) {
      if (!controller.signal.aborted) setError(inputError(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog id="setup" title="기타 연결" onClose={onClose}>
      <p>기타를 오디오 인터페이스의 Hi-Z 입력에 연결하세요. 브라우저의 마이크 권한이 필요합니다.</p>
      <p>
        <b>피드백 방지를 위해 헤드폰을 착용하고 출력 볼륨을 낮추세요.</b> 내장 마이크는 선택하지
        마세요. 인터페이스의 직접 모니터링은 꺼 주세요.
      </p>
      {devices.length > 0 && (
        <div id="devices">
          <label>
            오디오 입력
            <select
              disabled={busy}
              id="device"
              value={device}
              onChange={(e) => setDevice(e.target.value)}
            >
              {devices.map((d, i) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || '입력 ' + (i + 1)}
                </option>
              ))}
            </select>
          </label>
          <label>
            입력 채널
            <select
              disabled={busy}
              id="channel"
              value={channel}
              onChange={(e) => setChannel(Number(e.target.value))}
            >
              <option value="0">1 · 왼쪽</option>
              <option value="1">2 · 오른쪽</option>
              <option value="-1">1 + 2 · 스테레오 입력</option>
            </select>
          </label>
          <p>
            기타를 꽂은 단자에 맞춰 1 또는 2를 선택하세요. 모니터링 중에도 채널을 바꿀 수 있습니다.
          </p>
          <button className="outline" disabled={busy} onClick={() => listen(true)}>
            장치 다시 찾기
          </button>
        </div>
      )}
      <p id="error" role="alert">
        {error}
      </p>
      <button className="primary" id="listen" onClick={() => listen()} disabled={busy}>
        {busy ? '연결 확인 중…' : devices.length ? '모니터링 시작' : '입력 장치 찾기'}
      </button>
    </Dialog>
  )
}

// Never request a particular interface until the player has selected one.
export function captureDevices() {
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    throw new Error('마이크를 사용할 수 없습니다. HTTPS 주소를 Chrome 또는 Edge에서 직접 여세요.')
  }
  return navigator.mediaDevices
}

export async function listDevices() {
  const devices = captureDevices()
  async function inputs() {
    const all = await devices.enumerateDevices()
    return {
      inputs: all.filter((d) => d.kind === 'audioinput' && d.deviceId),
      outputs: all.filter(
        (d) =>
          d.kind === 'audiooutput' &&
          d.deviceId &&
          d.deviceId !== 'default' &&
          d.deviceId !== 'communications',
      ),
    }
  }
  const known = await inputs()
  // Opening the OS default microphone can fail even if the target USB
  // interface is available. Only open it to reveal protected device labels.
  if (known.inputs.length && known.inputs.every((d) => d.label)) return known
  const probe = await devices.getUserMedia({ audio: true })
  try {
    const available = await inputs()
    if (!available.inputs.length) throw new DOMException('No input devices', 'NotFoundError')
    return available
  } finally {
    for (const track of probe.getTracks()) track.stop()
  }
}

export function inputError(error: unknown) {
  if (error instanceof RangeError)
    return '브라우저에서 모노 입력만 감지했습니다. CH 1을 선택하거나 운영체제의 녹음 장치를 스테레오로 설정하세요.'
  if (!(error instanceof Error)) return '기타 입력을 시작할 수 없습니다. 장치를 다시 선택하세요.'
  switch (error.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return '마이크 접근이 차단됐습니다. 주소창의 사이트 설정과 운영체제에서 마이크를 허용하세요. 앱 안에서 열었다면 Chrome 또는 Edge로 직접 여세요.'
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return '오디오 입력을 찾지 못했습니다. USB 연결과 운영체제의 녹음 장치를 확인한 후 다시 찾으세요.'
    case 'OverconstrainedError':
      return '선택한 입력을 열 수 없습니다. 장치를 다시 찾고 녹음 채널 설정을 확인하세요.'
    case 'NotReadableError':
    case 'TrackStartError':
    case 'AbortError':
      return '입력 장치를 열 수 없습니다. 다른 앱의 장치 독점 사용을 해제하고 USB 연결과 드라이버를 확인하세요.'
    case 'NotSupportedError':
      return '이 브라우저에서 오디오 장치를 연결할 수 없습니다. Chrome 또는 Edge에서 열고 장치의 샘플레이트를 44.1 kHz로 설정해 보세요.'
    default:
      return error.message || '오디오 입력을 시작할 수 없습니다.'
  }
}

// Chromium exposes these optional Media Capture / Web Audio extensions.
// Neither number includes the complete input-to-headphones path.
type RoutableContext = AudioContext & {
  setSinkId?: (deviceId: string) => Promise<void>
  sinkId?: string
}
export function latencyReport(context: AudioContext, track: MediaStreamTrack) {
  const { latency } = track.getSettings() as MediaTrackSettings & { latency?: number }
  const ms = (seconds?: number) =>
    seconds && Number.isFinite(seconds) && seconds > 0
      ? (seconds * 1000).toFixed(1) + ' ms'
      : '미제공'
  return {
    capture: ms(latency),
    buffer: ms(context.baseLatency),
    output: ms(context.outputLatency),
  }
}

export function supportsOutputs() {
  return (
    typeof AudioContext !== 'undefined' &&
    typeof (AudioContext.prototype as RoutableContext).setSinkId === 'function'
  )
}

export async function selectOutput(context: RoutableContext, id: string) {
  if (!context.setSinkId || (context.sinkId ?? '') === id) return
  try {
    await context.setSinkId(id)
  } catch {
    throw new Error(
      '선택한 출력 장치를 열지 못했습니다. 시스템 기본 출력을 선택하고 운영체제에서 인터페이스를 지정하세요.',
    )
  }
}

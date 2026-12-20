import { useEffect, useRef, useState } from 'react'
import type { AudioEngine } from '../../audio/web/AudioEngine'
import { selectOutput } from './latency'
import { captureDevices, listDevices } from './devices'

export interface LiveSession {
  context: AudioContext
  track: MediaStreamTrack
  meters: AnalyserNode[]
  channel: number
  route: (channel: number) => void
}

export function useGuitarInput(engine: AudioEngine) {
  const [session, setSession] = useState<LiveSession>()
  const cleanup = useRef<() => void>(() => {})
  function disconnect() {
    cleanup.current()
    cleanup.current = () => {}
    setSession(undefined)
  }
  useEffect(() => {
    window.addEventListener('pagehide', disconnect)
    return () => {
      window.removeEventListener('pagehide', disconnect)
      cleanup.current()
    }
  }, [])
  async function connect(id: string, channel: number, signal: AbortSignal, output = '') {
    const devices = captureDevices()
    const { context, input } = await engine.open()
    signal.throwIfAborted()
    await selectOutput(context, output)
    signal.throwIfAborted()
    const audio: MediaTrackConstraints & { latency: ConstrainDouble } = {
      latency: { ideal: 0 },
      autoGainControl: false,
      echoCancellation: false,
      noiseSuppression: false,
      channelCount: { ideal: 2 },
      sampleRate: { ideal: context.sampleRate },
      deviceId: { exact: id },
    }
    const media = await devices.getUserMedia({ audio })
    const nodes: AudioNode[] = []
    function release() {
      for (const node of nodes) node.disconnect()
      for (const track of media.getTracks()) {
        track.onended = null
        track.stop()
      }
    }
    try {
      signal.throwIfAborted()
      const track = media.getAudioTracks()[0]
      if (!track || track.readyState === 'ended')
        throw new DOMException('No live input', 'NotReadableError')
      const mono = track.getSettings().channelCount === 1
      if (mono && channel !== 0) throw new RangeError()
      const source = context.createMediaStreamSource(media)
      const splitter = context.createChannelSplitter(2)
      nodes.push(source, splitter)
      source.connect(splitter)
      // Keep both raw channels metered even if only one is sent to the amp.
      const meters = Array.from({ length: mono ? 1 : 2 }, (_, i) => {
        const meter = context.createAnalyser()
        meter.fftSize = 2048
        splitter.connect(meter, i)
        nodes.push(meter)
        return meter
      })
      let previous: number | undefined
      function route(next: number) {
        if (previous === next) return
        if (previous === -1) source.disconnect(input)
        else if (previous !== undefined) splitter.disconnect(input, previous, 0)
        if (next === -1) source.connect(input)
        else splitter.connect(input, next, 0)
        previous = next
        setSession({ context, track, meters, channel: next, route })
      }
      track.onended = disconnect
      route(channel)
      cleanup.current = release
    } catch (error) {
      release()
      throw error
    }
  }
  return { connect, disconnect, session, listDevices }
}
export type GuitarInput = ReturnType<typeof useGuitarInput>

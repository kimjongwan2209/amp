import { useEffect, useRef, useState } from 'react'
import type { AudioEngine } from '../../audio/web/AudioEngine'

const constraints = {
  autoGainControl: false,
  echoCancellation: false,
  noiseSuppression: false,
  channelCount: { ideal: 2 },
}
function stop(stream?: MediaStream) {
  stream?.getTracks().forEach((t) => t.stop())
}

export function useGuitarInput(engine: AudioEngine) {
  const [deviceName, setDeviceName] = useState('')
  const cleanup = useRef<() => void>(() => {})
  function disconnect() {
    cleanup.current()
    cleanup.current = () => {}
    setDeviceName('')
  }
  useEffect(() => {
    window.addEventListener('pagehide', disconnect)
    return () => {
      window.removeEventListener('pagehide', disconnect)
      cleanup.current()
    }
  }, [])
  async function listDevices() {
    const media = await navigator.mediaDevices.getUserMedia({ audio: constraints })
    try {
      const all = await navigator.mediaDevices.enumerateDevices()
      const inputs = all.filter((d) => d.kind === 'audioinput')
      if (!inputs.length) throw Error('No audio input')
      return inputs
    } finally {
      stop(media)
    }
  }
  async function connect(id: string, channel: number, signal: AbortSignal) {
    const { context, input } = await engine.open()
    signal.throwIfAborted()
    const media = await navigator.mediaDevices.getUserMedia({
      audio: { ...constraints, deviceId: { exact: id } },
    })
    try {
      signal.throwIfAborted()
      const track = media.getAudioTracks()[0]
      const pair = channel === -1
      if ((pair || channel === 1) && track.getSettings().channelCount === 1) throw new RangeError()
      const source = context.createMediaStreamSource(media)
      const splitter = context.createChannelSplitter(2)
      if (pair) source.connect(input)
      else {
        source.connect(splitter)
        splitter.connect(input, channel, 0)
      }
      track.onended = disconnect
      cleanup.current = () => {
        track.onended = null
        source.disconnect()
        splitter.disconnect()
        stop(media)
      }
      setDeviceName(track.label + ' · CH ' + (pair ? '1 + 2' : channel + 1))
    } catch (e) {
      stop(media)
      throw e
    }
  }
  return { connect, disconnect, deviceName, listDevices }
}
export type GuitarInput = ReturnType<typeof useGuitarInput>

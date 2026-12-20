import { useEffect, useRef, useState } from 'react'
import type { AudioBus, AudioEngine } from '../../audio/web/AudioEngine'
import { loadDemo, loadFile, type Track } from './track'
import { Transport } from './Transport'

export function usePlayer(engine: AudioEngine) {
  const [transport] = useState(() => new Transport())
  const [track, setTrack] = useState<Track>()
  const [playing, setPlaying] = useState(false)
  const [loop, setLoop] = useState(true)
  const [busy, setBusy] = useState(true)
  const [status, setStatus] = useState('데모 불러오는 중…')
  const bus = useRef<AudioBus>(undefined)
  const generation = useRef(0)
  useEffect(() => {
    const controller = new AbortController()
    const id = ++generation.current
    loadDemo(controller.signal)
      .then((track) => {
        if (generation.current === id) {
          setTrack(track)
          setStatus('재생 준비 완료')
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus('데모를 불러오지 못했습니다.')
      })
      .finally(() => {
        if (generation.current === id) setBusy(false)
      })
    transport.onEnd = () => {
      setPlaying(false)
      setStatus('재생 준비 완료')
    }
    return () => {
      generation.current++
      controller.abort()
      transport.reset()
    }
  }, [transport])

  function pause(at = transport.position()) {
    transport.pause(at)
    setPlaying(false)
    setStatus(at ? '일시 정지' : '재생 준비 완료')
  }
  async function toggle() {
    if (busy || !track) return
    if (playing) {
      pause()
      return
    }
    const id = ++generation.current
    setBusy(true)
    try {
      const ready = await engine.open()
      if (id !== generation.current) return
      bus.current = ready
      transport.start(ready, track.pcm, track.right)
      setPlaying(true)
      setStatus('재생 중')
    } catch {
      setStatus('오디오 시작 실패 · Chrome 또는 Edge에서 열어 주세요')
    } finally {
      if (generation.current === id) setBusy(false)
    }
  }
  function seek(at: number) {
    transport.seek(at, bus.current)
    if (!playing) setStatus(at ? '일시 정지' : '재생 준비 완료')
  }
  function toggleLoop() {
    const at = transport.position()
    transport.loop = !loop
    setLoop(!loop)
    if (playing) seek(at)
  }
  async function openFile(file: File) {
    if (busy) return
    pause()
    const id = ++generation.current
    setBusy(true)
    setStatus('파일 읽는 중…')
    try {
      const next = await loadFile(file)
      if (id !== generation.current) return
      transport.reset()
      setTrack(next)
      setStatus('재생 준비 완료')
    } catch (e) {
      setStatus(
        e instanceof RangeError
          ? '5분 · 100MB 이하의 파일을 선택하세요'
          : '파일을 읽을 수 없습니다. WAV 또는 MP3를 선택하세요.',
      )
    } finally {
      if (generation.current === id) setBusy(false)
    }
  }
  return {
    transport,
    track,
    playing,
    loop,
    busy,
    status,
    setStatus,
    pause,
    toggle,
    seek,
    toggleLoop,
    openFile,
  }
}
export type PlayerState = ReturnType<typeof usePlayer>

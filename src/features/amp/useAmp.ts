import { useCallback, useState } from 'react'
import { defaultCabinet } from '../rack/impulses'
import type { CabinetSettings, AmpSettings, Parameter, ChannelMode } from '../../audio/types'
import { presets } from '../../audio/models'

const defaults = { gain: 50, bass: 50, middle: 50, treble: 50, master: 50 }
export function useAmp() {
  const [settings, set] = useState<AmpSettings>({
    model: 1,
    inputDb: 0,
    cabinet: defaultCabinet,
    mode: 'mono',
    knobs: defaults,
    enabled: true,
  })
  function select(index: number) {
    const model = (index + presets.length) % presets.length
    set((s) => ({ ...s, model, enabled: true }))
  }
  function setKnob(key: Parameter, value: number) {
    set((s) => ({ ...s, knobs: { ...s.knobs, [key]: value } }))
  }
  function enable(enabled: boolean) {
    set((s) => ({ ...s, enabled }))
  }
  function setMode(mode: ChannelMode) {
    set((s) => ({ ...s, mode }))
  }
  const setInputDb = useCallback(
    (db: number) => set((s) => ({ ...s, inputDb: Math.max(-24, Math.min(24, db)) })),
    [],
  )
  function setCabinet(change: Partial<CabinetSettings>) {
    set((s) => ({ ...s, cabinet: { ...(s.cabinet ?? defaultCabinet), ...change } }))
  }
  function reset() {
    set((s) => ({ ...s, knobs: defaults }))
  }
  return { settings, setInputDb, setCabinet, setKnob, select, enable, setMode, reset }
}
export type AmpControls = ReturnType<typeof useAmp>

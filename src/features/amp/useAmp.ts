import { useState, useSyncExternalStore } from 'react'
import { defaultCabinet } from '../rack/impulses'
import type { CabinetSettings, AmpSettings, Parameter, ChannelMode } from '../../audio/types'
import { AudioEngine } from '../../audio/web/AudioEngine'
import { presets } from '../../audio/models'

const defaults = { gain: 50, bass: 50, middle: 50, treble: 50, master: 50 }

// Send changes in the input handler. React observes the same immutable snapshot
// so that wheel, drag, reset, calibration and WAV export cannot diverge.
function createControls() {
  let state: AmpSettings = {
    model: 1,
    inputDb: 0,
    cabinet: defaultCabinet,
    mode: 'mono',
    knobs: defaults,
    enabled: true,
  }
  const engine = new AudioEngine(state)
  const listeners = new Set<() => void>()
  function update(change: Partial<AmpSettings>) {
    state = { ...state, ...change }
    engine.configure(state)
    listeners.forEach((listener) => listener())
  }
  return {
    engine,
    snapshot: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    select(index: number) {
      update({ model: (index + presets.length) % presets.length, enabled: true })
    },
    setKnob(key: Parameter, value: number) {
      if (state.knobs[key] !== value) update({ knobs: { ...state.knobs, [key]: value } })
    },
    enable(enabled: boolean) {
      update({ enabled })
    },
    setMode(mode: ChannelMode) {
      update({ mode })
    },
    setInputDb(db: number) {
      update({ inputDb: Math.max(-24, Math.min(24, db)) })
    },
    setCabinet(change: Partial<CabinetSettings>) {
      update({ cabinet: { ...(state.cabinet ?? defaultCabinet), ...change } })
    },
    reset() {
      update({ knobs: defaults })
    },
    resetTone() {
      update({ knobs: { ...state.knobs, bass: 50, middle: 50, treble: 50 } })
    },
  }
}
export function useAmp() {
  const [controls] = useState(createControls)
  const settings = useSyncExternalStore(controls.subscribe, controls.snapshot)
  return { ...controls, settings }
}
export type AmpControls = ReturnType<typeof useAmp>

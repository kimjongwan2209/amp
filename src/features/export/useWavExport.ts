import { useEffect, useRef, useState } from 'react'
import { presets } from '../../audio/models'
import type { AmpSettings, Samples } from '../../audio/types'
import { download } from '../../shared/lib/download'
import type { RenderRequest } from './wav'
import RenderWorker from './render.worker?worker'

export function useWavExport(notify: (message: string) => void) {
  const worker = useRef<Worker>(null)
  const [progress, setProgress] = useState<number | null>(null)
  useEffect(() => () => worker.current?.terminate(), [])
  function save(
    pcm: Samples,
    name: string,
    settings: AmpSettings,
    right?: Samples,
    credits?: ArrayBuffer,
  ) {
    if (worker.current) return
    const filename =
      name.replace(/\.[^.]+$/, '') +
      ' - ' +
      (settings.enabled ? presets[settings.model].name : 'Dry') +
      '.wav'
    const active = (worker.current = new RenderWorker())
    setProgress(0)
    function stop() {
      active.terminate()
      worker.current = null
      setProgress(null)
    }
    active.onerror = () => {
      stop()
      notify('WAV 변환 실패')
    }
    active.onmessage = ({ data }: MessageEvent<number | ArrayBuffer>) => {
      if (typeof data === 'number') {
        setProgress(data)
        return
      }
      // Preserve the demo's LIST/INFO chunk without changing the PCM or tagging user audio.
      if (credits) new DataView(data).setUint32(4, data.byteLength + credits.byteLength - 8, true)
      download(new Blob(credits ? [data, credits] : [data], { type: 'audio/wav' }), filename)
      stop()
    }
    active.postMessage({ models: presets, settings, pcm, right } satisfies RenderRequest)
  }
  return { save, progress }
}

export type WavExport = ReturnType<typeof useWavExport>

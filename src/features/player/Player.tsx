import { useEffect, useRef } from 'react'
import type { AmpSettings } from '../../audio/types'
import { Icon } from '../../shared/ui/Icon'
import type { WavExport } from '../export/useWavExport'
import { Waveform } from './Waveform'
import type { PlayerState } from './usePlayer'

export function Player({
  player,
  settings,
  exporter,
}: {
  player: PlayerState
  settings: AmpSettings
  exporter: WavExport
}) {
  const file = useRef<HTMLInputElement>(null)
  const { playing, toggle, track, busy, loop, toggleLoop, seek, openFile } = player
  const { save, progress } = exporter
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.code !== 'Space' || e.repeat || document.querySelector('dialog[open]')) return
      if (e.target instanceof HTMLElement && e.target.matches('button:focus-visible:not(#play)'))
        return
      e.preventDefault()
      void toggle()
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [toggle])
  return (
    <>
      <div className="tools">
        <span className="trackIcon">
          <Icon name="wave" />
        </span>
        <strong id="track">{track?.name ?? '기타 트랙'}</strong>
        {track?.demo && <small id="demo">DEMO</small>}
        <button
          className="outline"
          id="load"
          disabled={busy || progress !== null}
          onClick={() => file.current?.click()}
        >
          <Icon name="folder" />
          파일 열기
        </button>
        <button
          className="outline"
          id="save"
          disabled={!track || busy || progress !== null}
          onClick={() => track && save(track.pcm, track.name, settings, track.right, track.credits)}
        >
          <Icon name="download" />
          <span>{progress === null ? 'WAV 저장' : progress + '%'}</span>
        </button>
        <input
          type="file"
          ref={file}
          accept="audio/*,.wav,.mp3,.m4a,.ogg,.flac"
          hidden
          onChange={(e) => {
            const selected = e.target.files?.[0]
            e.target.value = ''
            if (selected) void openFile(selected)
          }}
        />
      </div>
      <div className="transport">
        <button
          id="play"
          aria-label={playing ? '일시 정지' : '재생'}
          onClick={toggle}
          disabled={busy || !track}
        >
          <Icon name={playing ? 'pause' : 'play'} />
        </button>
        <button id="start" title="처음으로" aria-label="처음으로" onClick={() => seek(0)}>
          <Icon name="start" />
        </button>
        <button
          id="loop"
          title="반복 재생"
          aria-label="반복 재생"
          aria-pressed={loop}
          onClick={toggleLoop}
        >
          <Icon name="loop" />
        </button>
        <Waveform {...player} />
      </div>
    </>
  )
}

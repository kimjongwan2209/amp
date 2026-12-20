import { useState, useRef } from 'react'
import { useKnobGesture } from './useKnobGesture'
import { KnobEditor } from './KnobEditor'

const ticks = (
  <svg aria-hidden="true" className="ticks" viewBox="0 0 120 120">
    {Array.from({ length: 21 }, (_, i) => (
      <path
        key={i}
        transform={'rotate(' + (-135 + i * 13.5) + ' 60 60)'}
        d={'M60 6v' + (i % 2 ? 3 : 6)}
        stroke="#372810"
        strokeWidth={i % 2 ? 1 : 2}
      />
    ))}
    <text x="17" y="110">
      0
    </text>
    <text x="90" y="110">
      100
    </text>
  </svg>
)
interface KnobProps {
  label: string
  value: number
  onChange: (value: number) => void
  defaultValue?: number
}
export function Knob({ label, value, onChange, defaultValue = 50 }: KnobProps) {
  const input = useRef<HTMLInputElement>(null)
  const [editing, setEditing] = useState(false)
  const { release, handlers } = useKnobGesture(value, onChange, defaultValue)
  return (
    <>
      <label
        className="control"
        onContextMenu={(e) => {
          e.preventDefault()
          release()
          setEditing(true)
        }}
      >
        <b>{label}</b>
        <div className="dial">
          {ticks}
          <div className="needle" style={{ transform: 'rotate(' + (value - 50) * 2.7 + 'deg)' }} />
          <input
            {...handlers}
            ref={input}
            type="range"
            aria-label={label}
            min={0}
            max={100}
            step={1}
            value={value}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                setEditing(true)
              }
            }}
            onChange={(e) => onChange(e.target.valueAsNumber)}
          />
        </div>
        <span className="reading">{value}</span>
      </label>
      {editing && input.current && (
        <KnobEditor
          label={label}
          value={value}
          anchor={input.current}
          close={(next) => {
            setEditing(false)
            if (next !== undefined) onChange(next)
          }}
        />
      )}
    </>
  )
}

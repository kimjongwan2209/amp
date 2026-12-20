interface Props {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
  unit: 'Hz' | 'dB'
  disabled?: boolean
}
export function Range({ label, value, min, max, step, onChange, unit, disabled }: Props) {
  const text = unit === 'Hz' ? value + ' Hz' : (value > 0 ? '+' : '') + value.toFixed(1) + ' dB'
  return (
    <label className="rack-range">
      <span>{label}</span>
      <b>{text}</b>
      <input
        aria-label={label}
        aria-valuetext={text}
        type="range"
        value={value}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onChange={(e) => onChange(e.currentTarget.valueAsNumber)}
      />
    </label>
  )
}

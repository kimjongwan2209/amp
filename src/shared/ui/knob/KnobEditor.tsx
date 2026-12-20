import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../Icon'
import { useOutsidePress } from '../../hooks/useOutsidePress'
import { clamp, parsePercent } from '../../lib/numbers'

interface Props {
  label: string
  anchor: HTMLInputElement
  value: number
  close: (value?: number) => void
}
export function KnobEditor({ label, anchor, value, close }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [text, setText] = useState(String(value))
  const [error, setError] = useState(false)
  const parsed = parsePercent(text)
  useOutsidePress(ref, true, () => close(parsed ?? undefined))
  useLayoutEffect(() => {
    const box = ref.current!
    function place() {
      const rect = anchor.getBoundingClientRect()
      const left = rect.left + (rect.width - box.offsetWidth) / 2
      const above = rect.top - box.offsetHeight - 12
      box.style.left = clamp(left, 8, innerWidth - box.offsetWidth - 8) + 'px'
      box.style.top =
        clamp(above >= 8 ? above : rect.bottom + 10, 8, innerHeight - box.offsetHeight - 8) + 'px'
    }
    place()
    const field = box.querySelector('input')!
    field.focus({ preventScroll: true })
    field.select()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place)
    }
  }, [anchor])
  return createPortal(
    <dialog
      id="knobEditor"
      ref={ref}
      open
      aria-labelledby="knobName"
      onKeyDown={(e) => {
        if (e.key === 'Escape') close()
      }}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))
          close(parsed ?? undefined)
      }}
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          if (parsed === null) setError(true)
          else close(parsed)
        }}
      >
        <label htmlFor="knobValue" id="knobName">
          {label}
        </label>
        <button type="button" id="cancelValue" aria-label="입력 취소" onClick={() => close()}>
          <Icon name="x" />
        </button>
        <input
          id="knobValue"
          inputMode="numeric"
          autoComplete="off"
          value={text}
          aria-describedby="knobHint"
          aria-invalid={error}
          onChange={(e) => {
            const next = e.target.value
            const invalid = next !== '' && parsePercent(next) === null
            setError(invalid)
            setText(invalid ? '' : next)
          }}
        />
        <button type="submit" className="primary">
          적용
        </button>
        <span id="knobHint">0~100 사이의 정수</span>
      </form>
    </dialog>,
    document.body,
  )
}

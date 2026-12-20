import { useEffect, useRef, type PointerEvent } from 'react'
import { clamp } from '../../lib/numbers'

interface Drag {
  id: number
  initial: number
  current: number
  x: number
  y: number
  moved: boolean
  wheel: boolean
  onChange: (value: number) => void
}
export function useKnobGesture(
  value: number,
  onChange: (value: number) => void,
  defaultValue: number,
) {
  const drag = useRef<Drag | null>(null)
  const previousClickStill = useRef(false)
  const adjusted = useRef(false)
  function update(d: Drag, next: number) {
    const current = clamp(Math.round(next), 0, 100)
    adjusted.current = true
    if (current !== d.current) {
      d.current = current
      d.onChange(current)
    }
  }
  // Install a non-passive wheel listener only during a held mouse gesture.
  function wheel(e: WheelEvent) {
    const d = drag.current
    if (!d || !e.deltaY) return
    e.preventDefault()
    d.wheel = true
    update(d, d.current - Math.sign(e.deltaY))
  }
  const stop = useRef<() => void>(() => {})
  function release() {
    stop.current()
  }
  useEffect(() => () => stop.current(), [])
  function down(e: PointerEvent<HTMLInputElement>) {
    if (e.button !== 0 || !e.isPrimary) return
    e.preventDefault()
    release()
    const target = e.currentTarget
    const id = e.pointerId
    target.focus({ preventScroll: true })
    target.setPointerCapture(id)
    adjusted.current = false
    drag.current = {
      id,
      initial: value,
      current: value,
      x: e.clientX,
      y: e.clientY,
      wheel: false,
      moved: false,
      onChange,
    }
    if (e.pointerType === 'mouse')
      document.addEventListener('wheel', wheel, { capture: true, passive: false })
    window.addEventListener('blur', release)
    stop.current = () => {
      drag.current = null
      stop.current = () => {}
      document.removeEventListener('wheel', wheel, true)
      window.removeEventListener('blur', release)
      if (target.hasPointerCapture(id)) target.releasePointerCapture(id)
      target.blur()
    }
  }
  function move(e: PointerEvent<HTMLInputElement>) {
    const d = drag.current
    if (!d || d.id !== e.pointerId || d.wheel) return
    const delta = d.y - e.clientY + e.clientX - d.x
    if (!d.moved && Math.abs(delta) < 3) return
    d.moved = true
    update(d, d.initial + delta / 1.6)
  }
  return {
    release,
    handlers: {
      onPointerDown: down,
      onPointerMove: move,
      onPointerUp: release,
      onPointerCancel: release,
      onLostPointerCapture: release,
      onClick: ({ detail }: { detail: number }) => {
        if (detail === 2 && previousClickStill.current && !adjusted.current) onChange(defaultValue)
        previousClickStill.current = detail === 1 && !adjusted.current
      },
    },
  }
}

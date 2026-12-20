import { useEffect, type RefObject } from 'react'

export function useOutsidePress(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  close: () => void,
) {
  useEffect(() => {
    if (!active) return
    function outside(e: PointerEvent) {
      if (e.target instanceof Node && !ref.current?.contains(e.target)) close()
    }
    document.addEventListener('pointerdown', outside, true)
    return () => document.removeEventListener('pointerdown', outside, true)
  }, [ref, active, close])
}

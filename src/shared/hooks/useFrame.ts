import { useEffect, useLayoutEffect, useRef } from 'react'

// Keep time-sensitive canvas work out of React's render cycle.
export function useFrame(draw: () => void, active = true) {
  const latest = useRef(draw)
  useLayoutEffect(() => {
    latest.current = draw
  })
  useEffect(() => {
    if (!active) return
    let id: number
    function frame() {
      latest.current()
      id = requestAnimationFrame(frame)
    }
    frame()
    return () => cancelAnimationFrame(id)
  }, [active])
}

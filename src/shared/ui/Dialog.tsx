import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { Icon } from './Icon'
export function Dialog({
  id,
  title,
  children,
  onClose,
}: {
  id: string
  title: string
  children: ReactNode
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog ref={ref} id={id} aria-labelledby={id + '-title'} onCancel={onClose}>
      <button className="close" aria-label="닫기" onClick={onClose}>
        <Icon name="x" />
      </button>
      <h2 id={id + '-title'}>{title}</h2>
      {children}
    </dialog>
  )
}

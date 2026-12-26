import { useEffect, useRef, useState } from 'react'

interface Hold<T> { item: T; startX: number; startY: number; x: number; y: number; isDragging: boolean; timer: number; pullsUp: boolean }

/**
 * Dragging that works with a mouse and with fingers. Things land on elements with a data-drop value,
 * or on '' when they're let go anywhere else.
 * On touch, press and hold to pick something up, or pull it straight up out of a row that scrolls sideways.
 */
export function useDrag<T>(onDrop: (item: T, target: string) => void) {
  const hold = useRef<Hold<T>>(null)
  const ghost = useRef<HTMLDivElement>(null)
  const justDragged = useRef(false)
  const drop = useRef(onDrop)
  drop.current = onDrop
  const [dragged, setDragged] = useState<T | null>(null)
  const [over, setOver] = useState('')

  useEffect(() => {
    let frame = 0
    const targetAt = (x: number, y: number) => document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop]')?.dataset.drop ?? ''
    /** Follows the pointer, and scrolls the page when it gets near the top or bottom. */
    const follow = () => {
      const h = hold.current
      if (!h?.isDragging) return
      if (ghost.current) ghost.current.style.transform = `translate(${h.x}px, ${h.y}px) translate(-50%, -60%) rotate(-5deg)`
      const tray = document.querySelector('[data-drop="tray"]')?.getBoundingClientRect()
      const bottom = tray && tray.top > innerHeight / 2 ? tray.top : innerHeight
      if (h.y < 120) scrollBy(0, -9)
      else if (h.y > bottom - 50 && h.y < bottom) scrollBy(0, 9)
      setOver(targetAt(h.x, h.y))
      frame = requestAnimationFrame(follow)
    }
    const begin = (h: Hold<T>) => {
      clearTimeout(h.timer)
      h.isDragging = true
      setDragged(h.item)
      frame = requestAnimationFrame(follow)
    }
    const end = () => {
      if (hold.current) clearTimeout(hold.current.timer)
      hold.current = null
      cancelAnimationFrame(frame)
      setDragged(null)
      setOver('')
    }
    const move = (e: PointerEvent) => {
      const h = hold.current
      if (!h) return
      h.x = e.clientX
      h.y = e.clientY
      if (h.isDragging) return
      const dx = Math.abs(h.x - h.startX), dy = Math.abs(h.y - h.startY)
      if (e.pointerType === 'mouse' ? dx + dy > 6 : h.pullsUp && dy > 8 && dy > dx) begin(h)
      else if (e.pointerType !== 'mouse' && dx + dy > 12) end()
    }
    const up = () => {
      const h = hold.current
      if (h?.isDragging) {
        drop.current(h.item, targetAt(h.x, h.y))
        // The click that follows a drag isn't meant as one.
        justDragged.current = true
        setTimeout(() => { justDragged.current = false }, 50)
      }
      end()
    }
    const holdStill = (e: TouchEvent) => { if (hold.current?.isDragging) e.preventDefault() }
    const click = (e: MouseEvent) => { if (justDragged.current) { e.preventDefault(); e.stopPropagation() } }
    const menu = (e: Event) => { if (hold.current) e.preventDefault() }
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') end() }
    const pickUp = () => { if (hold.current) begin(hold.current) }
    addEventListener('pointermove', move)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', end)
    addEventListener('touchmove', holdStill, { passive: false })
    addEventListener('click', click, true)
    addEventListener('contextmenu', menu)
    addEventListener('keydown', escape)
    addEventListener('cilantro-hold', pickUp)
    return () => {
      end()
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', end)
      removeEventListener('touchmove', holdStill)
      removeEventListener('click', click, true)
      removeEventListener('contextmenu', menu)
      removeEventListener('keydown', escape)
      removeEventListener('cilantro-hold', pickUp)
    }
  }, [])

  const grab = (item: T, pullsUp = false) => (e: React.PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary) return
    const timer = e.pointerType === 'mouse' ? 0 : window.setTimeout(() => dispatchEvent(new Event('cilantro-hold')), 260)
    hold.current = { item, startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY, isDragging: false, timer, pullsUp }
  }
  return { grab, dragged, over, ghost }
}

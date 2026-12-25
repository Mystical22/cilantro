import Matter from 'matter-js'
import { useEffect, useRef } from 'react'
import { drawings } from './pictures'

const { Bodies, Body, Composite, Engine, Sleeping } = Matter

interface Thing { body: Matter.Body; image: HTMLImageElement; width: number; height: number }

/** Ingredients that tumble into a heap. They can be dragged and thrown. Purely for fun, so screen readers skip it. */
export function Pile({ names, basket = false, className = '' }: { names: string[]; basket?: boolean; className?: string }) {
  const box = useRef<HTMLDivElement>(null)
  const sync = useRef<(names: string[]) => void>(() => {})

  useEffect(() => {
    const area = box.current!
    const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches
    const engine = Engine.create({ enableSleeping: true })
    engine.gravity.y = 1.1
    const things = new Map<string, Thing>()
    let width = area.clientWidth, height = area.clientHeight, frame = 0, last = 0, walls: Matter.Body[] = []
    let isGone = false, wanted: string[] = []

    // Tall enough that nothing thrown up comes down outside.
    const wallTop = basket ? 1200 : 5000
    function build() {
      Composite.remove(engine.world, walls)
      const solid = { isStatic: true, friction: 0.8 }
      const side = basket ? width * 0.1 : 0, tilt = basket ? 0.09 : 0, floor = basket ? height * 0.93 : height
      walls = [
        Bodies.rectangle(width / 2, floor + 50, width * 3, 100, solid),
        Bodies.rectangle(side - 50, height / 2 - wallTop / 2, 100, height + wallTop, { ...solid, angle: -tilt }),
        Bodies.rectangle(width - side + 50, height / 2 - wallTop / 2, 100, height + wallTop, { ...solid, angle: tilt }),
      ]
      Composite.add(engine.world, walls)
    }
    function draw() {
      for (const { body, image, width: w, height: h } of things.values()) {
        image.style.transform = `translate(${body.position.x - w / 2}px, ${body.position.y - h / 2}px) rotate(${body.angle}rad)`
      }
    }
    const isMoving = () => held !== null || [...things.values()].some((t) => !t.body.isSleeping)
    function step(time: number) {
      const passed = Math.min(33, time - last || 16)
      last = time
      Engine.update(engine, passed / 2)
      Engine.update(engine, passed / 2)
      draw()
      frame = isMoving() ? requestAnimationFrame(step) : 0
    }
    function wake() {
      if (isStill) {
        for (let i = 0; i < 400; i++) Engine.update(engine, 16)
        draw()
      } else if (!frame) {
        last = 0
        frame = requestAnimationFrame(step)
      }
    }

    sync.current = (list) => {
      wanted = list
      const keys = list.map((name, i) => `${name} ${list.slice(0, i).filter((n) => n === name).length}`)
      for (const [key, thing] of things) {
        if (keys.includes(key)) continue
        Composite.remove(engine.world, thing.body)
        thing.image.remove()
        things.delete(key)
      }
      // Big when there are few, smaller as the heap grows.
      const size = Math.max(38, Math.min(height * 0.5, 130, Math.sqrt((width * (basket ? 0.7 : 1) * height * 0.5) / Math.max(1, keys.length))))
      keys.forEach((key, i) => {
        if (things.has(key)) return
        const image = new Image()
        image.alt = ''
        image.draggable = false
        image.src = drawings[key.split(' ')[0]] ?? drawings.jar
        image.decode().catch(() => {}).then(() => {
          if (isGone || things.has(key) || !wanted.includes(key.split(' ')[0])) return
          const ratio = image.naturalWidth / image.naturalHeight || 1
          const w = size * Math.min(1.25, Math.sqrt(ratio) * 1.05), h = w / ratio
          const x = width * (basket ? 0.25 : 0.06) + ((i * 0.618) % 1) * width * (basket ? 0.5 : 0.88)
          const body = Bodies.rectangle(x, -h - (i % 6) * 46, w * 0.86, h * 0.9, {
            chamfer: { radius: Math.min(w, h) * 0.32 }, restitution: 0.25, friction: 0.5, frictionAir: 0.012, angle: ((i * 37) % 60 - 30) / 60, sleepThreshold: 40,
          })
          image.style.width = `${w}px`
          image.style.transform = 'translateY(-999px)'
          things.set(key, { body, image, width: w, height: h })
          area.append(image)
          Composite.add(engine.world, body)
          for (const other of things.values()) Sleeping.set(other.body, false)
          wake()
        })
      })
      if (things.size) wake()
    }

    // Dragging. A flick keeps its speed when let go.
    let held: { thing: Thing; dx: number; dy: number } | null = null
    const point = (e: PointerEvent) => {
      const edge = area.getBoundingClientRect()
      return { x: e.clientX - edge.left, y: e.clientY - edge.top }
    }
    const grab = (e: PointerEvent) => {
      const thing = [...things.values()].find((t) => t.image === e.target)
      if (!thing) return
      const { x, y } = point(e)
      held = { thing, dx: x - thing.body.position.x, dy: y - thing.body.position.y }
      area.setPointerCapture(e.pointerId)
      for (const t of things.values()) Sleeping.set(t.body, false)
      wake()
    }
    const move = (e: PointerEvent) => {
      if (!held) return
      const { x, y } = point(e), { body } = held.thing
      const reach = (v: number) => Math.max(-28, Math.min(28, v))
      Body.setVelocity(body, { x: reach((Math.max(0, Math.min(width, x)) - held.dx - body.position.x) * 0.35), y: reach((Math.min(height, y) - held.dy - body.position.y) * 0.35) })
    }
    const release = () => { held = null }
    area.addEventListener('pointerdown', grab)
    area.addEventListener('pointermove', move)
    area.addEventListener('pointerup', release)
    area.addEventListener('pointercancel', release)

    const resize = new ResizeObserver(() => {
      if (area.clientWidth === width && area.clientHeight === height) return
      width = area.clientWidth
      height = area.clientHeight
      build()
      const list = wanted
      sync.current([])
      sync.current(list)
    })
    build()
    resize.observe(area)
    return () => {
      isGone = true
      cancelAnimationFrame(frame)
      resize.disconnect()
      Engine.clear(engine)
      area.replaceChildren()
    }
  }, [basket])

  const list = names.join('|')
  useEffect(() => { sync.current(list ? list.split('|') : []) }, [list, basket])

  return (
    <div className={`pile ${basket ? 'in-basket' : ''} ${className}`} aria-hidden>
      {basket && <Weave part="back" />}
      <div className="things" ref={box} />
      {basket && <Weave part="front" />}
    </div>
  )
}

/** A shopping basket, in two layers so things can fall between them. */
function Weave({ part }: { part: 'back' | 'front' }) {
  const rows = [118, 146, 174, 202, 230], columns = Array.from({ length: 15 }, (_, i) => i)
  return (
    <svg className={`weave ${part}`} viewBox="0 0 400 280" preserveAspectRatio="none">
      {part === 'back' ? (
        <g fill="none" stroke="#e39c96" strokeLinecap="round">
          <path d="M92 92C96 -6 304 -6 308 92" strokeWidth="11" stroke="#d98a84" />
          <path d="M20 92L380 92L352 266L48 266Z" fill="#f3cfc9" stroke="none" />
        </g>
      ) : (
        <g fill="none" stroke="#e39c96" strokeLinecap="round" strokeWidth="5">
          {rows.map((y) => <path key={y} d={`M${20 + (y - 92) * 0.16} ${y}L${380 - (y - 92) * 0.16} ${y}`} />)}
          {columns.map((i) => <path key={i} d={`M${34 + i * 23.7} 96L${60 + i * 20} 264`} />)}
          <path d="M48 266L352 266" strokeWidth="13" />
          <path d="M14 92L386 92" strokeWidth="18" stroke="#eeb0aa" />
        </g>
      )}
    </svg>
  )
}

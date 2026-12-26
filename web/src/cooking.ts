import { useState } from 'react'

const key = 'cilantro-steps', hours = 12
/** The steps crossed off per recipe. They stay on this device, since they only matter while you're at the stove. */
type Cooking = Record<string, { at: number; done: string[] }>

function read(): Cooking {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '{}') as Cooking
    // By the next meal, the list is fresh again.
    return Object.fromEntries(Object.entries(saved).filter(([, c]) => Date.now() - c.at < hours * 3_600_000 && Array.isArray(c.done)))
  } catch { return {} }
}

/** The steps that are done, kept through a locked phone or a reload. A step that's been rewritten counts as new. */
export function useSteps(id: string): [done: string[], setDone: (done: string[]) => void] {
  const [done, setDone] = useState(() => read()[id]?.done ?? [])
  return [done, (next) => {
    setDone(next)
    const { [id]: _, ...others } = read()
    try { localStorage.setItem(key, JSON.stringify(next.length ? { ...others, [id]: { at: Date.now(), done: next } } : others)) } catch { /* It still works until the page closes. */ }
  }]
}

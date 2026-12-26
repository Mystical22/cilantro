import type { Size } from './scale'
import { neat } from './shopping'

export const vibes = ['breakfast', 'lunch', 'dinner', 'dessert', 'snack', 'drink'] as const
/** One of the usual ones above, or anything someone made up. */
export type Vibe = string

/** Tidies a category someone typed. It reuses the spelling of one that's already there. */
export function readVibe(text: string, known: readonly Vibe[] = vibes): Vibe {
  const typed = text.trim().replace(/\s+/g, ' ').slice(0, 24).trim()
  return known.find((v) => v.toLowerCase() === typed.toLowerCase()) ?? typed
}

const isUsual = (v: Vibe) => (vibes as readonly Vibe[]).includes(v)

/** A recipe's categories from a file: the usual ones in order, then its own. */
export function readVibes(found: unknown[]): Vibe[] {
  const read: Vibe[] = []
  for (const f of found) if (typeof f === 'string') read.push(readVibe(f, [...vibes, ...read]))
  const kept = [...new Set(read)].filter(Boolean)
  return [...vibes.filter((v) => kept.includes(v)), ...kept.filter((v) => !isUsual(v)).slice(0, 12)]
}

/** The usual categories, then the made-up ones in use. One that no recipe has is gone. */
export function vibesIn(recipes: Pick<Recipe, 'vibes'>[]): Vibe[] {
  const own: Vibe[] = []
  for (const v of recipes.flatMap((r) => r.vibes)) if (readVibe(v, [...vibes, ...own]) === v && !isUsual(v) && !own.includes(v)) own.push(v)
  return [...vibes, ...own.sort((a, b) => a.localeCompare(b))]
}

/** Only the usual ones say when a dish gets eaten. */
export const usualVibes = (r: Pick<Recipe, 'vibes'>) => r.vibes.filter(isUsual)
export type Shelf = 'mine' | 'wantToTry'
export type Source = 'own' | 'instagram' | 'restaurant' | 'link'

export interface Recipe {
  id: string
  title: string
  shelf: Shelf
  minutes: number | null
  /** How many servings it makes, as written. */
  makes: number | null
  /** 0.5 when it's halved, 2 when it's doubled. */
  size: Size
  vibes: Vibe[]
  ingredients: string[]
  steps: string[]
  notes: string
  source: Source
  /** Where it was eaten, for restaurant dishes. */
  restaurant: string
  link: string
  /** Days it was cooked, as YYYY-MM-DD. */
  cookedOn: string[]
  /** Goes up each time the user asks for a different painting of the dish. */
  look: number
}

export const newId = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`

export const newRecipe = (fields: Partial<Recipe> = {}): Recipe => ({
  id: newId(),
  title: '',
  shelf: 'mine',
  minutes: null,
  makes: null,
  size: 1,
  vibes: [],
  ingredients: [],
  steps: [],
  notes: '',
  source: 'own',
  restaurant: '',
  link: '',
  cookedOn: [],
  look: 0,
  ...fields,
})

/** Saved from a reel or a restaurant, but not written up yet. */
export const needsRecipe = (r: Recipe) => r.ingredients.length === 0 && r.steps.length === 0

/** One entry per non-empty line, trimmed. */
export const entries = (text: string) => text.split('\n').map((line) => line.trim()).filter(Boolean)

/** Only web links, so a pasted or imported link can't run code. */
export function webLink(text: string): string {
  try {
    const url = new URL(text.trim())
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : ''
  } catch {
    return ''
  }
}

export function sourceOf(link: string): Source {
  if (!link) return 'own'
  const host = new URL(link).hostname
  return host === 'instagram.com' || host.endsWith('.instagram.com') ? 'instagram' : 'link'
}

/** The id in a YouTube link: a Short, a normal video, or a youtu.be link. */
export function videoIdIn(link: string): string {
  if (!webLink(link)) return ''
  const url = new URL(link.trim())
  const host = url.hostname.replace(/^(?:www|m|music)\./, '')
  const id = host === 'youtu.be' ? url.pathname.split('/')[1]
    : host === 'youtube.com' ? url.searchParams.get('v') ?? url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1]
    : ''
  return /^[\w-]{11}$/.test(id ?? '') ? id! : ''
}

export const facts = (r: Recipe) =>
  [usualVibes(r).join(' or '), ...r.vibes.filter((v) => !isUsual(v)), r.minutes ? `${r.minutes} min` : '', r.makes ? `makes ${neat(r.makes * r.size)}` : ''].filter(Boolean).join(', ')

/** Plain text version for sending to a friend. */
export const shareText = (r: Recipe) =>
  [
    r.title,
    facts(r),
    r.ingredients.map((i) => `• ${i}`).join('\n'),
    r.steps.map((s, i) => `${i + 1}. ${s}`).join('\n'),
    r.link,
  ].filter(Boolean).join('\n\n')

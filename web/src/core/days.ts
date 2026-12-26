/** Days are kept as YYYY-MM-DD in the user's own time zone. */
export const dayOf = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export const dateOf = (day: string) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const today = () => dayOf(new Date())

export const addDays = (day: string, count: number) => {
  const date = dateOf(day)
  date.setDate(date.getDate() + count)
  return dayOf(date)
}

export const longDay = (day: string) =>
  dateOf(day).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })

/** Every day in the month, with nulls to line the first one up under its weekday. */
export function monthGrid(year: number, month: number): (string | null)[] {
  const blanks = new Date(year, month, 1).getDay()
  const count = new Date(year, month + 1, 0).getDate()
  return [...Array(blanks).fill(null), ...Array.from({ length: count }, (_, i) => dayOf(new Date(year, month, i + 1)))]
}

/** The seven days around this one, Sunday first like the month. */
export const weekOf = (day: string) => Array.from({ length: 7 }, (_, i) => addDays(day, i - dateOf(day).getDay()))

/** "Dec 20 – 26" */
export function weekName(day: string): string {
  const week = weekOf(day), first = dateOf(week[0]), last = dateOf(week[6])
  const isOneMonth = first.getMonth() === last.getMonth()
  const short = (date: Date) => date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  return `${short(first)} – ${isOneMonth ? last.getDate() : short(last)}`
}

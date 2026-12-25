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

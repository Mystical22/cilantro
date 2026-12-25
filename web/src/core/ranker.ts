/**
 * Finds a recipe's place in a best-first ranking by asking "which was better?"
 * Each answer halves the range, so even 100 recipes take at most 7 questions.
 */
export interface Ranker {
  ranked: string[]
  low: number
  high: number
}

export const startRanking = (ranked: string[]): Ranker => ({ ranked, low: 0, high: ranked.length })

const middle = (r: Ranker) => Math.floor((r.low + r.high) / 2)

/** The recipe to compare against next, or null once the place is known. */
export const opponent = (r: Ranker) => (r.low < r.high ? r.ranked[middle(r)] : null)

export const answer = (r: Ranker, newOneIsBetter: boolean): Ranker =>
  newOneIsBetter ? { ...r, high: middle(r) } : { ...r, low: middle(r) + 1 }

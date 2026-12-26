/** What someone has already done on this device, so the hint about it can go. */
type Lesson = 'cilantro-planned' | 'cilantro-saw-plan'

export function hasLearned(lesson: Lesson): boolean {
  try { return localStorage.getItem(lesson) !== null } catch { return false }
}

export function learn(lesson: Lesson) {
  try { localStorage.setItem(lesson, 'yes') } catch { /* The hint comes back next time. */ }
}

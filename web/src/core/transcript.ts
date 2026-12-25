/** Reads a recipe out of what someone says in a video. Rougher than a written one, so it's always checked over. */

const stamp = /^\s*\(?(?:\d{1,2}:)?\d{1,2}:\d{2}\)?\s*/
/** YouTube also copies the time in words: "1 minute, 3 seconds". */
const spokenStamp = /^\s*(?:\d+ (?:hours?|minutes?|seconds?)(?:, )?)+(?=\D|$)/i

const numbers: Record<string, string> = {
  one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', twelve: '12',
}
const unit = String.raw`(?:grams?|g|kg|ml|l|oz|ounces?|lbs?|pounds?|cups?|tbsp|tablespoons?|tsp|teaspoons?|cloves?|cans?|packs?|bunch|slices?|pinch|handful|splash|knob|sticks?|blocks?|heads?|stalks?|sprigs?|pieces?|scoops?|dash|drizzle)`
const verb = String.raw`(?:add|bake|beat|blend|boil|chop|combine|cook|cover|cut|dice|drain|drizzle|drop|flip|fold|fry|garnish|grate|grill|heat|knead|marinate|mash|melt|microwave|mince|mix|peel|place|pour|preheat|press|put|rinse|roast|saute|sauté|scramble|season|serve|simmer|slice|soak|spread|sprinkle|steam|stir|toast|top|toss|whisk)`
/** Words that can't be part of an ingredient's name, so it ends there. */
const nameEnds = new RegExp(String.raw`[,.;:!?(\d]|\b(?:and|with|in|into|on|until|for|then|to|over|at|plus|i|i'm|you|we|we're|you're|it|it's|that|this|which|is|are|here|so|because|just|now|next|if|or|as|about|from|but|okay|let|gonna|going|the|a|an|once|when|while|goes|go|${verb})\b`, 'i')
const notFood = /^\s*(?:°|degrees?|minutes?|mins?|hours?|seconds?|times?|servings?|people|more|of (?:them|these|my)|things?|ways?|days?|ingredients?|steps?|recipes?|side|sides|other|thing)\b/i

/** Lots of short lines with a time each. A few times in a description are just chapters. */
export function isTranscript(text: string): boolean {
  const lines = text.split('\n').filter((l) => l.trim() && !/^\s*https?:\/\/\S+\s*$/.test(l))
  const stamped = lines.filter((l) => stamp.test(l)).length
  return stamped >= 4 && stamped >= lines.length * 0.3 && !/^\W*ingredients?\W*$/im.test(text)
}

export function readTranscript(text: string): { ingredients: string[]; steps: string[] } {
  const talk = text.split('\n')
    .filter((l) => !/^\s*(?:https?:\/\/\S+|\[.*\]|transcript|search in video)\s*$/i.test(l))
    // The time in words is on the same line as the time, or alone on the next one.
    .map((l, i, all) => (stamp.test(l) || (i > 0 && !all[i - 1].replace(stamp, '').trim()) ? l.replace(stamp, '').replace(spokenStamp, '') : l).trim())
    .join(' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(new RegExp(String.raw`\b(?:half a|a half)\s+(?=${unit}\b)`, 'gi'), '1/2 ')
    .replace(new RegExp(String.raw`\b(?:a |one )?(quarter|third)(?: of a)?\s+(?=${unit}\b)`, 'gi'), (_, part: string) => (part.toLowerCase() === 'third' ? '1/3 ' : '1/4 '))
    .replace(/\ba couple(?: of)?\s+/gi, '2 ')
    .replace(new RegExp(String.raw`\ban?\s+(?=${unit}\b)`, 'gi'), '1 ')
    .replace(/(?<!\b(?:this|that|the|each|every|last|no|which|good|another) )\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve)\b(?! (?:of|is|at|by|more|thing)\b)/gi, (w) => numbers[w.toLowerCase()])
    .trim()

  const ingredients = new Map<string, string>()
  for (const match of talk.matchAll(new RegExp(String.raw`(?<![\w/.:])(\d+\s+\d+\/\d+|\d+\/\d+|\d*\.?\d+)\s*(${unit}\b)?\s*(?:of\s+)?(?:the\s+|my\s+|some\s+)?`, 'gi'))) {
    const rest = talk.slice(match.index + match[0].length)
    if (notFood.test(rest)) continue
    const name = rest.split(nameEnds)[0].trim().split(' ').slice(0, 3).join(' ').toLowerCase()
    if (name.length > 2 && !ingredients.has(name)) ingredients.set(name, [match[1], match[2], name].filter(Boolean).join(' '))
  }

  const steps = talk
    .split(/(?<=[.!?])\s+|,?\s+(?=(?:and then|then|now|next|after that|once|finally|from there)\b)/i)
    .map((s) => s.replace(/^(?:(?:and|so|okay|ok|now|then|next|all right|alright|first|finally|after that|from there|um|uh|just|i'm|i am|you're|you are|we're|we are|i|you|we|gonna|going to|want to|wanna|i'll|we'll|you'll|let's|start by)[\s,]+)+/i, '').replace(/[.,]+$/, '').trim())
    .filter((s) => s.split(' ').length > 2 && new RegExp(String.raw`\b${verb}(?:ing)?\b`, 'i').test(s))
    .map((s) => s[0].toUpperCase() + s.slice(1))
  return { ingredients: [...ingredients.values()], steps }
}

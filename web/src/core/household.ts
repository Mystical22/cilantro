/** Things for around the house and their drawings. Looked up before foods, so "dish soap" isn't a fish and "cat food" isn't cod. */
export const household: [string, string][] = [
  ['papertowels', 'paper towels?|kitchen (?:roll|towel|paper)'], ['toiletpaper', 'toilet (?:paper|roll|tissue)|loo roll|tp$'],
  ['diapers', 'diapers?|nappy|nappies|pull-ups'], ['petfood', '(?:cat|dog|pet|kitten|puppy|bird|fish|hamster) (?:food|treats?|litter|kibble)|kibble|litter'],
  ['tissues', 'tissues?|kleenex|napkins?|(?:baby|wet|cleaning|disinfecting|makeup) wipes|wipes|cotton (?:pads?|balls?|swabs?|rounds?)|q-?tips?'],
  ['dishsoap', 'dish (?:soap|liquid|detergent)|dishwashing|washing up liquid|dawn$'], ['barsoap', 'bar soap|soap bars?|bar of soap'],
  ['pumpbottle', '(?:hand|body|face|liquid) ?(?:soap|wash|cream|lotion|sanitizer)|soap|shampoo|conditioner|lotion|moisturi[sz]er|sunscreen|sanitizer|face ?wash|cleanser|shaving (?:cream|foam|gel)|deodorant'],
  ['toothpaste', 'tooth ?(?:paste|brush(?:es)?)|floss|mouth ?wash'], ['razor', 'razors?|shavers?'],
  ['detergent', '(?:laundry|dishwasher) (?:detergent|pods?|tablets?|soap|liquid|salt)|detergent|fabric softener|softener|bleach|stain remover|dryer sheets?'],
  ['spraybottle', '(?:cleaning|bathroom|glass|surface|all-purpose|disinfectant|bug|room) (?:spray|cleaner)|cleaner|windex|disinfectant|air freshener'],
  ['sponge', 'sponges?$|scrubbers?|scouring pads?|scrub (?:brush|daddy)|steel wool'],
  ['trashbags', '(?:trash|garbage|bin|rubbish|compost) (?:bags?|liners?)|bin ?liners?'],
  ['foil', '(?:tin|aluminu?m|aluminium|kitchen) foil|foil|(?:plastic|cling|saran) (?:wrap|film)|cling ?film|(?:parchment|baking|wax|greaseproof) paper'],
  ['zipbags', 'zip ?loc(?: bags?)?|zip ?lock(?: bags?)?|(?:sandwich|freezer|storage|snack|plastic) bags?'],
  ['battery', 'battery|batteries'], ['lightbulb', 'light ?bulbs?|led bulbs?'], ['candle', 'candles?|matches|lighters?'],
  ['flowers', 'flowers|bouquet|roses|tulips'], ['medicine', 'medicine|medication|vitamins?|ibuprofen|advil|tylenol|aspirin|paracetamol|pain ?killers?|allergy (?:pills?|meds)|pills?|supplements?|cough syrup'],
  ['bandage', 'band-?aids?|bandages?|plasters'], ['cups', '(?:paper|plastic|disposable|solo) cups?'],
  ['cutlery', '(?:plastic|disposable|wooden) (?:forks?|spoons?|knives|cutlery|utensils)|cutlery|utensils|chopsticks'], ['d_plate', '(?:paper|plastic|disposable) (?:plates?|bowls?)'],
]

/** Whole words only, so that "soapberry" or "litters" don't count. */
const patterns = household.map(([art, words]) => [art, new RegExp(`(?<![\\w-])(?:${words})(?![\\w-])`, 'i')] as const)
export const householdDrawing = (name: string) => patterns.find(([, words]) => words.test(name.trim()))?.[0]
